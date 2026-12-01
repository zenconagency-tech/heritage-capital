import { LegalShell } from '../components/LegalShell'

export function Terms() {
  return (
    <LegalShell
      title="Terms"
      description="The terms that apply when you use this Heritage Capital website and the information it provides."
      updated="December 1, 2026"
      sections={[
        {
          title: 'Acceptance of terms',
          paragraphs: [
            'By using this site, you agree to these terms and to use the site only for lawful purposes. If you do not agree, please do not use the site.',
            'This site is an illustrative demo. No account, deposit, loan, or investment product is offered through this experience.',
          ],
        },
        {
          title: 'Product information',
          paragraphs: [
            'Rates, limits, fees, and product descriptions shown here are examples for demonstration only. They may be inaccurate, incomplete, or changed at any time and do not constitute an offer or commitment.',
            'Before opening an account or applying for credit in a live environment, review the official disclosures, fee schedules, and agreements provided by the financial institution.',
          ],
        },
        {
          title: 'Digital banking use',
          paragraphs: [
            'If access to online or mobile banking is provided, you are responsible for maintaining the confidentiality of your credentials and for activity that occurs under your account.',
            'Notify the institution promptly if you suspect unauthorized access. Security procedures may include additional verification before certain actions are completed.',
          ],
        },
        {
          title: 'Intellectual property',
          paragraphs: [
            'The Heritage Capital name, visual identity, copy, and page design presented here are provided for demonstration purposes. You may not reproduce or redistribute them for commercial use without permission.',
          ],
        },
        {
          title: 'Limitation of liability',
          paragraphs: [
            'Information on this site is provided as-is. To the extent permitted by law, the site and its contributors are not liable for indirect or consequential damages arising from use of the site.',
            'Nothing in these terms limits rights that cannot be limited under applicable law.',
          ],
        },
        {
          title: 'Governing law and changes',
          paragraphs: [
            'These terms are governed by the laws of the State of Colorado, without regard to conflict-of-law principles.',
            'We may update these terms as the site evolves. The current version will always be posted on this page with the most recent update date.',
          ],
        },
      ]}
    />
  )
}
