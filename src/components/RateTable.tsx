import { useContent } from '../context/contentStore'

export function RateTable() {
  const { rateRows } = useContent()
  return (
    <div className="surface-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-brand-50 text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
            <tr>
              <th scope="col" className="px-6 py-4">
                Product
              </th>
              <th scope="col" className="px-6 py-4">
                Rate
              </th>
              <th scope="col" className="px-6 py-4">
                Type
              </th>
              <th scope="col" className="px-6 py-4">
                Term
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {rateRows.map((row) => (
              <tr key={row.product} className="transition-colors hover:bg-sand-50">
                <th scope="row" className="px-6 py-4 font-semibold text-brand-950">
                  {row.product}
                </th>
                <td className="px-6 py-4 font-semibold text-brand-700">{row.rate}</td>
                <td className="px-6 py-4 text-brand-600">{row.type}</td>
                <td className="px-6 py-4 text-brand-600">{row.term}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
