import { LegalShell } from '../components/LegalShell'

export function Privacy() {
  return (
    <LegalShell
      title="Privacy"
      description="How Heritage Capital handles information, protects it, and gives you a say in what happens to it."
      updated="December 1, 2026"
      sections={[
        {
          title: 'Information we collect',
          paragraphs: [
            'We collect information you provide directly, such as your name, contact details, account preferences, and messages you send through this site. If you apply for a product, we may also collect identification, employment, and financial details needed to evaluate your request.',
            'We automatically collect limited technical information, such as browser type, device type, and pages visited, to keep the site secure and improve the experience. We do not sell personal information.',
          ],
        },
        {
          title: 'How we use information',
          paragraphs: [
            'Information is used to respond to inquiries, provide and administer products, prevent fraud, meet legal obligations, and communicate about services that may be relevant to you.',
            'We may use aggregated or de-identified information for reporting and planning. Aggregated information does not identify you personally.',
          ],
        },
        {
          title: 'Sharing and safeguards',
          paragraphs: [
            'We share information only with trusted service providers who need it to perform work on our behalf, with your direction, or when required by law. These providers are expected to maintain appropriate security and confidentiality.',
            'We use administrative, technical, and physical safeguards designed to protect information against unauthorized access, loss, or misuse. No system can be guaranteed completely secure.',
          ],
        },
        {
          title: 'Your choices',
          paragraphs: [
            'You may request access to your information, ask for corrections, or ask about how your information is used by contacting us through the contact page. We will verify requests before taking action.',
            'You can limit optional communications by following unsubscribe instructions in messages where available. Essential service messages may still be sent.',
          ],
        },
        {
          title: 'Cookies and analytics',
          paragraphs: [
            'This demo site does not set advertising cookies. A production site may use essential cookies for security and session management, and analytics tools only with appropriate notice and consent.',
          ],
        },
        {
          title: 'Contact us',
          paragraphs: [
            'For privacy questions, use the contact page or write to the address listed in the footer. We aim to respond within one business day.',
          ],
        },
      ]}
    />
  )
}
