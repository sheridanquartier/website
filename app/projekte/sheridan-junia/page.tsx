import type { Metadata } from 'next'
import ProjectShowcasePage from '@/components/ProjectShowcasePage'
import { projectAssets } from '@/lib/projectAssets'
import { getProjectMetadata, getPublicProject } from '@/lib/publicProjects'

const project = getPublicProject('sheridan-junia')
const assets = projectAssets[project.key]

export const metadata: Metadata = getProjectMetadata(project)

export default function SheridanJuniaPage() {
  return <ProjectShowcasePage project={project} heroImage={assets.hero} gallery={assets.gallery} />
}
