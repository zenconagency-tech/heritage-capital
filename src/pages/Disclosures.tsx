import { LegalShell } from '../components/LegalShell'

export function Disclosures() {
  return (
    <LegalShell
      title="Disclosures"
      description="Important details about rates, fees, lending, and the limits of information shown on this site."
      updated="December 1, 2026"
      sections={[
        {
          title: 'Important information',
          paragraphs: [
            'The rates, balances, rewards, and product descriptions shown throughout this site reflect current offerings and may change without notice. Nothing on this site constitutes an offer, commitment, or recommendation.',
            'Product availability, pricing, and terms are subject to eligibility, identity verification, and applicable program rules. Please review the official disclosures, fee schedules, and agreements before opening an account.',
          ],
        },
        {
          title: 'Deposit accounts',
          paragraphs: [
            'Annual Percentage Yield is variable unless explicitly stated for a certificate term. Fees, minimum balances, and transaction limits may affect returns. Account availability is subject to identity verification and applicable program rules.',
          ],
        },
        {
          title: 'Lending',
          paragraphs: [
            'Advertised rates are examples. Actual approval, rate, and terms depend on credit history, income, collateral, loan purpose, and applicable law. Prequalification may use a soft credit inquiry; final applications may require a hard inquiry.',
          ],
        },
        {
          title: 'Digital services',
          paragraphs: [
            'Mobile deposit, card controls, bill pay, and account alerts may require enrollment and eligible devices. Service availability, transaction limits, and processing times can vary.',
          ],
        },
      ]}
    />
  )
}
