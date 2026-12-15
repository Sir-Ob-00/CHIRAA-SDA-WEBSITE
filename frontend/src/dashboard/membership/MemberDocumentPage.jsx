import { Link, useParams } from 'react-router-dom'
import { DemoPage, DemoRestricted } from '../components/DemoUi'
import { useDemo } from '../demo/demoStore'
import DocumentViewer from './DocumentViewer'

export default function MemberDocumentPage() {
  const {id}=useParams(),state=useDemo()
  if(!['system-admin','local-church-clerk'].includes(state.session.role))return <DemoRestricted/>
  return <DemoPage title="Original membership document" description="Confidential source document. Access is checked against your active assignment."><Link to="/cdsdac/members" className="text-sm font-semibold text-indigo-600">Back to membership register</Link><DocumentViewer documentId={id}/></DemoPage>
}
