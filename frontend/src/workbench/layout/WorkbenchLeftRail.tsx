import { WorkspacePanel } from '../workspace/WorkspacePanel'
import type { ReactNode } from 'react'
import type { WorkspaceInfo, WorkspaceSearchHit } from '../../api/types'

export interface WorkbenchLeftRailProps {
  topContent?: ReactNode
  workspace: WorkspaceInfo | null
  workspaceBusy: boolean
  workspaceInitHint: string | null
  workspaceSearching: boolean
  workspaceSearchQuery: string | null
  workspaceSearchHits: WorkspaceSearchHit[]
  onOpenWorkspace: (path: string) => void
  onInitWorkspace: (path: string) => void
  onCloseWorkspace: () => void
  onRefreshWorkspace: () => void
  onSearchWorkspace: (query: string) => void
  onBrowseDirectory: () => Promise<string | null>
  onDismissInitHint: () => void
  onTrashWorkspaceProject: (path: string) => void
  /** SF1：源操作进行中参数输入/项目打开临时禁用 */
  sourceBusy?: boolean
  onSelectProjectPath: (path: string) => void
}

export function WorkbenchLeftRail({
  workspace,
  workspaceBusy,
  workspaceInitHint,
  workspaceSearching,
  workspaceSearchQuery,
  workspaceSearchHits,
  topContent,
  onOpenWorkspace,
  onInitWorkspace,
  onCloseWorkspace,
  onRefreshWorkspace,
  onSearchWorkspace,
  onBrowseDirectory,
  onDismissInitHint,
  onTrashWorkspaceProject,
  sourceBusy = false,
  onSelectProjectPath,
}: WorkbenchLeftRailProps) {
  return (
    <aside className="left-rail" data-testid="left-rail">
      <WorkspacePanel
        workspace={workspace}
        busy={workspaceBusy}
        workspaceInitHint={workspaceInitHint}
        searching={workspaceSearching}
        searchQuery={workspaceSearchQuery}
        searchHits={workspaceSearchHits}
        onOpenWorkspace={onOpenWorkspace}
        onInitWorkspace={onInitWorkspace}
        onCloseWorkspace={onCloseWorkspace}
        onRefreshWorkspace={onRefreshWorkspace}
        onSearchWorkspace={onSearchWorkspace}
        onBrowseDirectory={onBrowseDirectory}
        onDismissInitHint={onDismissInitHint}
        onTrashWorkspaceProject={onTrashWorkspaceProject}
        onLoadProjectPath={onSelectProjectPath}
        projectOpenDisabled={sourceBusy}
      />
      {topContent}
    </aside>
  )
}
