import Link from "next/link";
export const metadata = { title: "Privacy and cookies" };
export default function Privacy() {
  return (
    <main className="page-width admin-page">
      <h1>Privacy and cookies</h1>
      <p>
        JokeZap is operated by Axion Web Studio Ltd. For privacy requests,
        contact the operator through{" "}
        <a className="text-link" href="https://www.axo.ie">
          axo.ie
        </a>
        {process.env.SUPPORT_EMAIL ? ` or ${process.env.SUPPORT_EMAIL}` : ""}.
      </p>
      <h2>Reading and voting</h2>
      <p>
        You can read without an account. When you vote or share, we use a signed
        browser identifier to prevent duplicate votes and count shares/copies.
        Scores can be changed. Your last selected score is also remembered in
        browser storage for that joke revision. Browser identifiers are not
        proof of a unique person, and we apply additional request limits. Raw IP
        addresses are not stored in JokeZap tables; short-lived keyed hashes are
        used to limit requests.
      </p>
      <h2>Optional analytics</h2>
      <p>
        JokeZap’s own analytics runs only after you choose Allow analytics. It records the
        page path, referring domain, UTM campaign labels, a browser identifier
        and a tab-session identifier. We do not record page query strings,
        account pages or admin pages. Our raw analytics events are retained for up
        to 90 days when scheduled maintenance runs. You can change your choice
        with Privacy preferences. Do Not Track and Global Privacy Control
        disable analytics collection.
      </p>
      <p>
        If you allow analytics, JokeZap also uses Google Analytics to measure
        public page views. Google may use analytics cookies and process browser,
        device and visit information; the integration does not enable advertising
        features. You can learn more in the{" "}
        <a className="text-link" href="https://policies.google.com/privacy">
          Google Privacy Policy
        </a>
        . Changing your analytics preference stops future Google Analytics
        collection on JokeZap.
      </p>
      <h2>Accounts and suggestions</h2>
      <p>
        Supabase manages your login and password. Your public profile shows the
        name, handle and avatar you choose; it does not show your email.
        Suggestions remain private until approved. You can remove your JokeZap
        profile in your account; this does not remove a shared login used by
        other services. Contact us for other access, correction or deletion
        requests.
      </p>
      <h2>Email subscriptions</h2>
      <p>
        Email updates require confirmation. We store your address, preferences,
        subscription state and delivery results, and send through Resend when
        configured. You can unsubscribe from any newsletter. Pending unconfirmed
        requests are removed after 30 days when maintenance runs. We retain
        subscription suppression and delivery records to respect opt-outs and
        investigate delivery problems.
      </p>
      <h2>Storage and providers</h2>
      <p>
        Vercel hosts the site and Supabase stores application data. Resend
        processes email delivery when enabled. These providers also operate
        their own service logs. We do not sell your personal data.
      </p>
      <p>
        <Link className="text-link" href="/">
          Back to jokes
        </Link>
      </p>
    </main>
  );
}
