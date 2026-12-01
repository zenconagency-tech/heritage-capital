import { LegalShell } from '../components/LegalShell'

export function Accessibility() {
  return (
    <LegalShell
      title="Accessibility"
      description="Our commitment to making Heritage Capital usable by everyone, on every device."
      updated="December 1, 2026"
      sections={[
        {
          title: 'Our commitment',
          paragraphs: [
            'We want every visitor to be able to read, navigate, and act on the information on this site. Accessibility is treated as a core quality standard, not an afterthought.',
            'This site aims to follow Web Content Accessibility Guidelines 2.2 Level AA practices, including semantic structure, visible focus states, and clear form labels.',
          ],
        },
        {
          title: 'Keyboard and assistive technology',
          paragraphs: [
            'Interactive elements are reachable by keyboard, and focus indicators are visible. Menus, forms, and disclosures are built with native browser behavior wherever possible.',
            'Images that convey meaning use alternative text, while decorative graphics are hidden from assistive technology.',
          ],
        },
        {
          title: 'Feedback',
          paragraphs: [
            'If you encounter a barrier, use the contact page and describe the page and the problem. We aim to respond within one business day and will provide information in an accessible format on request.',
          ],
        },
        {
          title: 'Ongoing improvements',
          paragraphs: [
            'We review accessibility with each release and update this page as standards and technology change. Automated checks are supported by manual review of real user flows.',
          ],
        },
      ]}
    />
  )
}
