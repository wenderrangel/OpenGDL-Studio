import type { ReactNode } from 'react'
import type { CompileIssue } from '../../api/types'
import { PanelEmpty } from '../../components/PanelEmpty'
import { useT } from '../../i18n'

interface ValidationLogProps {
  parameterIssues: string[]
  compileIssues: CompileIssue[]
  warnings: string[]
  onIssueSelect: (issue: CompileIssue) => void
  onSelectPanel: (panel: '3d' | 'parameters') => void
}

export function ValidationLog({
  parameterIssues,
  compileIssues,
  warnings,
  onIssueSelect,
  onSelectPanel,
}: ValidationLogProps) {
  const t = useT()
  const compileErrors = compileIssues.filter((issue) => issue.severity === 'error')
  const compileWarnings = compileIssues.filter((issue) => issue.severity !== 'error')
  const hasIssues = parameterIssues.length > 0 || compileIssues.length > 0 || warnings.length > 0

  if (!hasIssues) {
    return (
      <div className="validation-log validation-log--empty">
        <PanelEmpty icon="✓" title={t('validation.empty')} />
      </div>
    )
  }

  return (
    <div className="validation-log">
      <ValidationSection title={t('validation.section.parameters')}>
        {parameterIssues.map((issue, index) => (
          <li key={`${index}-${issue}`}>
            <button type="button" className="validation-log__item" onClick={() => onSelectPanel('parameters')}>
              {issue}
            </button>
          </li>
        ))}
      </ValidationSection>
      <ValidationSection title={t('validation.section.compile')}>
        {compileErrors.map((issue, index) => (
          <li key={`${index}-${issue.script}-${issue.line}-${issue.message}`}>
            <IssueButton issue={issue} onSelect={onIssueSelect} />
          </li>
        ))}
      </ValidationSection>
      <ValidationSection title={t('validation.section.warnings')}>
        {compileWarnings.map((issue, index) => (
          <li key={`${index}-${issue.script}-${issue.line}-${issue.message}`}>
            <IssueButton issue={issue} onSelect={onIssueSelect} />
          </li>
        ))}
        {warnings.map((warning, index) => (
          <li key={`${index}-${warning}`}>
            <button type="button" className="validation-log__item" onClick={() => onSelectPanel('3d')}>
              {warning}
            </button>
          </li>
        ))}
      </ValidationSection>
    </div>
  )
}

function ValidationSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="validation-log__section">
      <h2 className="validation-log__heading">{title}</h2>
      <ul className="validation-log__list">{children}</ul>
    </section>
  )
}

function IssueButton({ issue, onSelect }: { issue: CompileIssue; onSelect: (issue: CompileIssue) => void }) {
  const location = issue.script
    ? `${issue.script}${issue.line !== null ? `:${issue.line}` : ''}`
    : ''

  return (
    <button type="button" className="validation-log__item" onClick={() => onSelect(issue)}>
      {location ? `${location} — ` : ''}
      {issue.message}
    </button>
  )
}
