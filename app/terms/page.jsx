import Link from "next/link";
import LegalPage, { ContactLine } from "../../components/LegalPage.jsx";
import { getAnalyticsConfig } from "../../lib/analytics.js";
import { SITE } from "../../lib/site.js";

export const metadata = {
  title: `Terms of Use & Disclaimer · ${SITE.name}`,
  description: `The terms for using ${SITE.name}.`,
};

const analyticsEnabled = getAnalyticsConfig(process.env) !== null;

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use & Disclaimer" analyticsEnabled={analyticsEnabled}>
      <h2>1. Agreement</h2>
      <p>
        These terms apply to your use of the {SITE.name} website (the &ldquo;Service&rdquo;), run by {SITE.operator}{" "}
        (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the Service you agree to them. If you don&rsquo;t agree, please
        don&rsquo;t use it.
      </p>

      <h2>2. The Service</h2>
      <p>
        {SITE.name} is a free tool that detects and removes hidden Unicode characters, unusual whitespace and formatting
        artifacts from text. It runs entirely in your browser and requires no account. How your data is handled is
        described in our <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>3. Disclaimer: no warranty</h2>
      <p>
        The Service is provided <strong>&ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any
        kind</strong>, express or implied, including fitness for a particular purpose, accuracy and non-infringement.
        In particular:
      </p>
      <ul>
        <li>
          Detection is based on character properties and rules. It may miss characters, flag characters you wanted to
          keep, or change text in ways you didn&rsquo;t expect.
        </li>
        <li>
          <strong>Always review the cleaned text before using it</strong>, and keep your original, especially for
          code, data, legal, academic or other important documents.
        </li>
        <li>We don&rsquo;t guarantee that the Service will be available, uninterrupted or error-free.</li>
      </ul>

      <h2>4. Not an AI detector</h2>
      <p>
        {SITE.name} does <strong>not</strong> determine whether text was written by a person or by AI. The characters
        it highlights are also produced by word processors, keyboards and websites. Its results must not be used as
        evidence that anyone used AI, plagiarized or acted dishonestly.
      </p>

      <h2>5. Your responsibilities</h2>
      <p>
        You are responsible for the text you process and for how you use the results, including making sure you have
        the right to use that text and that your use is lawful. We claim no rights to your text and never receive it.
      </p>

      <h2>6. Acceptable use</h2>
      <p>
        Don&rsquo;t misuse the Service, for example by trying to disrupt or overload it, gain unauthorized access to
        it or its hosting, or use it for anything illegal.
      </p>

      <h2>7. Limitation of liability</h2>
      <p>
        To the fullest extent permitted by law, we are not liable for any indirect, incidental, special, consequential
        or punitive damages, or for any loss of data, profits, revenue, reputation or opportunity, arising from your
        use of (or inability to use) the Service or its results, even if we were told such damages were possible. To
        the extent liability can&rsquo;t be excluded, our total liability for all claims is limited to the amount you
        paid to use the Service, which is nothing.
      </p>
      <p>
        Nothing in these terms limits rights you have under consumer protection laws that cannot be waived by
        contract.
      </p>

      <h2>8. Open-source code</h2>
      <p>
        The source code is available on <a href={SITE.repoUrl}>GitHub</a> under the {SITE.license} License, which
        governs your use of the code (including its own warranty disclaimer). These terms govern your use of this
        hosted website.
      </p>

      <h2>9. Third-party services and links</h2>
      <p>
        The Service relies on third parties such as our hosting provider and, if you allow it, our analytics provider.
        We are not responsible for third-party websites or services we link to.
      </p>

      <h2>10. Changes</h2>
      <p>
        We may change, suspend or discontinue the Service, or update these terms, at any time. The date at the top
        shows the latest version, and continuing to use the Service after a change means you accept the updated
        terms.
      </p>

      <h2>11. Contact</h2>
      <p>
        Questions about these terms? Contact us <ContactLine />.
      </p>
    </LegalPage>
  );
}
