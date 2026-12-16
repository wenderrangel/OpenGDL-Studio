import { PanelEmpty } from '../../components/PanelEmpty'
import { useT } from '../../i18n'

interface ComparePaneProps {
  referenceImageUrl: string | null
  alt?: string
}

export function ComparePane({ referenceImageUrl, alt = 'reference' }: ComparePaneProps) {
  const t = useT()

  return (
    <div className="compare-pane">
      {referenceImageUrl !== null ? (
        <img src={referenceImageUrl} alt={alt} className="compare-pane__image" />
      ) : (
        <PanelEmpty icon="▧" title={t('preview.compare.empty')} />
      )}
    </div>
  )
}
