import Link from "next/link";
/* eslint-disable react/no-unescaped-entities */

export const metadata = {
  title: "Privacy Policy | CryptoX",
  description: "Learn how CryptoX collects, uses, stores and protects personal information.",
};

const updated = "17 December 2026";

export default function PrivacyPolicyPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#0b0e11", color: "#eaecef", padding: "48px 20px 80px" }}>
      <article style={{ maxWidth: 900, margin: "0 auto", lineHeight: 1.75 }}>
        <Link href="/" style={{ color: "#f0b90b", textDecoration: "none", fontWeight: 700 }}>₿ CryptoX</Link>
        <p style={{ color: "#a7b1bc", fontSize: 13, letterSpacing: 1.2, marginTop: 34 }}>LEGAL</p>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 46px)", lineHeight: 1.15, margin: "8px 0 12px" }}>Privacy Policy</h1>
        <p style={{ color: "#a7b1bc", marginTop: 0 }}>Last updated: {updated}</p>
        <p>
          This Privacy Policy explains how CryptoX ("CryptoX", "we", "us" or "our") collects, uses,
          stores and shares information when you visit or use https://www.cryptox.live, its account
          features and its customer-support tools (together, the "Service"). Please read it before
          creating an account or submitting information.
        </p>

        <h2>1. Information we collect</h2>
        <p><strong>Account and identity information.</strong> When you register or sign in, we process your email address, account identifier and, where supplied, your name. If you choose Google sign-in, Google provides account information made available through the sign-in flow, such as your email address, name and provider identifier. We use this information to create and authenticate your CryptoX account. We do not ask for your Google password.</p>
        <p><strong>Authentication and technical information.</strong> Our authentication service processes session and security information needed to keep you signed in and protect your account. The website and its hosting, authentication and security providers may generate technical logs such as IP address, browser or device information, request timestamps and diagnostic events.</p>
        <p><strong>Payment and deposit information.</strong> If you submit a deposit request, we process the asset and amount, payment method, UPI reference/UTR or blockchain transaction hash, selected network where applicable, request status and the payment screenshot you upload. Screenshots are stored in our configured file-storage service and associated with your account and request. Do not upload information that is not needed to review the payment.</p>
        <p><strong>Customer-support information.</strong> If you use the support tools, we process the category and contents of your messages, conversation identifiers and related timestamps. Published FAQs may also be displayed to you. If the automated support assistant is enabled, the message and selected category you submit may be sent to OpenAI's API to generate a response. The assistant request is made using the message and category; it is not designed to send your account password, payment screenshot or session token to OpenAI.</p>
        <p><strong>Information you choose to provide.</strong> Any other information you voluntarily send to CryptoX, including information in a support conversation, is processed to respond to your request.</p>

        <h2>2. How we use information</h2>
        <ul>
          <li>Create, authenticate and maintain your account and sign-in session.</li>
          <li>Display the Service and its account, wallet, order and support interfaces.</li>
          <li>Receive, record and review deposit requests, payment references and uploaded proof.</li>
          <li>Respond to support requests, provide FAQs and operate the automated support assistant when enabled.</li>
          <li>Protect the Service, detect abuse, investigate errors and maintain security.</li>
          <li>Meet applicable legal obligations and establish, exercise or defend legal claims.</li>
        </ul>

        <h2>3. Google user data</h2>
        <p>
          When you choose Continue with Google, CryptoX uses the Google sign-in information made
          available to authenticate you and associate your Google account with your CryptoX account.
          We use Google user data for account access, account administration and security. We do not
          sell Google user data, use it for targeted advertising, or use it for purposes unrelated to
          providing or maintaining the sign-in feature. We do not transfer Google user data to third
          parties except to service providers that help operate authentication and the Service, when
          necessary, or where required by law. Our use and transfer of information received from
          Google APIs also complies with the Google API Services User Data Policy, including its
          Limited Use requirements.
        </p>

        <h2>4. How information is shared</h2>
        <p>We do not sell personal information. We share information only as reasonably necessary for the purposes described in this Policy:</p>
        <ul>
          <li><strong>Supabase:</strong> authentication, database, file storage and related application services. Account records, support records and submitted deposit information are processed through the Supabase project configured for CryptoX.</li>
          <li><strong>Vercel:</strong> website hosting, delivery and application infrastructure. Technical request information may be processed to serve and secure the website.</li>
          <li><strong>Google:</strong> identity and authentication information when you choose Google sign-in.</li>
          <li><strong>OpenAI:</strong> the text of a support question and its category may be sent to the OpenAI API when the automated support assistant is enabled. If that integration is not configured or is unavailable, the Service may use a limited built-in response instead.</li>
          <li><strong>Authorities and legal recipients:</strong> where disclosure is required by applicable law, valid legal process, or necessary to protect rights, users or the security of the Service.</li>
        </ul>
        <p>These providers process information under their own terms and privacy policies. Their processing may take place in countries other than the country where you live.</p>

        <h2>5. Cookies and similar technologies</h2>
        <p>
          CryptoX and its authentication provider use cookies or similar browser storage where
          necessary to maintain sign-in sessions, complete authentication redirects and protect
          account access. If you block or clear these technologies, some account features may not
          work correctly. Hosting and security providers may also use technical logs to operate and
          protect the Service.
        </p>

        <h2>6. Data retention</h2>
        <p>
          We retain account information while your account is active and for as long as reasonably
          necessary to provide the Service, resolve support matters, maintain security records,
          review payment requests, comply with legal obligations and resolve disputes. Payment
          references, deposit evidence and support records may be retained after an account is
          closed where a legitimate operational, security or legal reason requires it. Retention
          periods can vary depending on the type of information and the circumstances.
        </p>

        <h2>7. Your choices and privacy requests</h2>
        <p>
          You may stop using Google sign-in and choose another available sign-in method. You can
          request access to, correction of or deletion of personal information associated with your
          account by contacting CryptoX through the in-app customer-support channel. We may need to
          verify your identity before acting on a request. We may retain information that we are
          legally required or otherwise permitted to keep, and deletion may affect your ability to
          use account features.
        </p>

        <h2>8. Security</h2>
        <p>
          We use service providers and technical controls intended to protect information, including
          authenticated account access and access-controlled application services. No website,
          storage system or transmission method can be guaranteed to be completely secure. Keep
          your password and verification codes private, use a unique password and never send
          CryptoX support your password, one-time password, recovery code, seed phrase or private key.
        </p>

        <h2>9. Children's privacy</h2>
        <p>
          The Service is not intended for children under 18, and we do not knowingly collect personal
          information from children under 18. If you believe a child has provided information to
          CryptoX, contact us through the support channel so we can review the request.
        </p>

        <h2>10. Changes to this Policy</h2>
        <p>
          We may update this Policy when the Service, our data practices or applicable requirements
          change. The updated version will be published on this page with a revised "Last updated"
          date. Please review this page periodically.
        </p>

        <h2>11. Contact CryptoX</h2>
        <p>
          For questions about this Policy or requests relating to your personal information, contact
          CryptoX through the customer-support feature available on the website after signing in.
        </p>

        <p style={{ color: "#a7b1bc", borderTop: "1px solid #2b3139", paddingTop: 24, marginTop: 44, fontSize: 13 }}>
          This Policy describes the Service's current features and configured service providers. It
          is a privacy notice, not a guarantee of regulatory compliance or a substitute for legal
          advice.
        </p>
        <Link href="/" style={{ color: "#f0b90b", textDecoration: "none" }}>Return to CryptoX</Link>
      </article>
    </main>
  );
}
