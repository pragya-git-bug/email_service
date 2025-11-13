const nodemailer = require("nodemailer");

const sendEmail = async (to, subject, html) => {
  try {
    // Check if environment variables are set
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      throw new Error("Email configuration missing: EMAIL_USER and EMAIL_PASS must be set");
    }

    // Determine SMTP settings based on email domain or environment variables
    const emailDomain = process.env.EMAIL_USER.split('@')[1]?.toLowerCase();
    
    let smtpConfig;
    
    // Priority 1: If custom SMTP settings are provided, use them (for custom email servers)
    if (process.env.SMTP_HOST) {
      smtpConfig = {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === "true" || process.env.SMTP_PORT === "465",
        requireTLS: process.env.SMTP_SECURE !== "true", // Require TLS for non-SSL connections
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
        tls: {
          rejectUnauthorized: process.env.SMTP_REJECT_UNAUTHORIZED !== "false" // Default to true for security
        }
      };
      console.log(`📧 Using custom SMTP: ${process.env.SMTP_HOST}:${smtpConfig.port}`);
    }
    // Hostinger email service (common custom domain hosting)
    // Hostinger uses: smtp.hostinger.com (most reliable)
    else if (emailDomain && !emailDomain.includes("gmail.com") && !emailDomain.includes("outlook.com") && !emailDomain.includes("hotmail.com")) {
      // Hostinger SMTP settings - use smtp.hostinger.com as default
      const hostingerSMTP = process.env.SMTP_HOST || `smtp.hostinger.com`;
      
      smtpConfig = {
        host: hostingerSMTP,
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === "true" || process.env.SMTP_PORT === "465",
        requireTLS: process.env.SMTP_SECURE !== "true",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
        tls: {
          rejectUnauthorized: false // Hostinger sometimes uses self-signed certificates
        }
      };
      console.log(`📧 Using Hostinger SMTP: ${hostingerSMTP}:${smtpConfig.port}`);
    } 
    // Priority 2: For Gmail or Google Workspace (custom domains on Google)
    else if (emailDomain === "gmail.com" || emailDomain?.endsWith(".gmail.com")) {
      smtpConfig = {
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      };
      console.log('📧 Using Gmail service');
    }
    // Priority 3: For Microsoft 365 / Outlook
    else if (emailDomain === "outlook.com" || emailDomain === "hotmail.com" || emailDomain === "live.com" || emailDomain?.endsWith(".onmicrosoft.com")) {
      smtpConfig = {
        host: "smtp.office365.com",
        port: 587,
        secure: false,
        requireTLS: true,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      };
      console.log('📧 Using Microsoft 365 SMTP');
    }
    // Fallback: If none of the above match, this shouldn't happen
    else {
      throw new Error(
        `Unable to determine SMTP settings for email domain: ${emailDomain}. ` +
        `Please set SMTP_HOST in your .env file. For Hostinger, try: SMTP_HOST=mail.${emailDomain} or SMTP_HOST=smtp.hostinger.com`
      );
    }

    const transporter = nodemailer.createTransport(smtpConfig);

    const mailOptions = {
      from: `"Auth App" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    };

    await transporter.sendMail(mailOptions);
    console.log("✅ Email sent successfully");
  } catch (error) {
    console.error("❌ Email sending failed:", error.message);
    
    // Provide helpful error messages for common issues
    if (error.message.includes("Invalid login") || error.message.includes("BadCredentials") || error.message.includes("535")) {
      const helpfulError = new Error(
        "Email authentication failed. Please verify:\n" +
        "1. EMAIL_USER and EMAIL_PASS are correct in your .env file\n" +
        "2. For Gmail/Google Workspace: Use an App Password (https://myaccount.google.com/apppasswords)\n" +
        "3. For custom email servers: Verify SMTP_HOST, SMTP_PORT, and credentials with your email provider"
      );
      helpfulError.originalError = error.message;
      throw helpfulError;
    }
    
    if (error.message.includes("ECONNREFUSED") || error.message.includes("ETIMEDOUT")) {
      const helpfulError = new Error(
        `Cannot connect to SMTP server (${process.env.SMTP_HOST || 'configured host'}). ` +
        "Please verify:\n" +
        "1. SMTP_HOST is correct\n" +
        "2. SMTP_PORT is correct (usually 587 or 465)\n" +
        "3. Your firewall/network allows SMTP connections"
      );
      helpfulError.originalError = error.message;
      throw helpfulError;
    }
    
    throw error;
  }
};

module.exports = sendEmail;
