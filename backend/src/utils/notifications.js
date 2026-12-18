// Called inside the report transaction: a failed save cannot leave a false alert.
export async function notifyReport(client,req,{kind,report,submitted=false,status}) {
  const roles=kind==='clerk'?(submitted?['district-clerk']:['local-church-clerk']):kind==='treasury'?(submitted?['district-treasury']:['local-treasurer']):submitted?['system-admin','district-pastor','district-clerk',...(report.church_id?['district-department-leader']:[])]:report.church_id?['local-church-clerk','local-department-leader']:['district-department-leader']
  const label={clerk:'Quarterly clerk report',treasury:'Treasury report',programme:'Programme report'}[kind]
  const period=report.period_id || report.month || report.quarter || null
  const title=`${label} ${submitted?'submitted':status.toLowerCase()}`
  const message=submitted?`${label}${period?` for ${period}`:''} is ready for review.`:`${label}${period?` for ${period}`:''}: ${status}. Open the report to view the review and any required changes.`
  const base=kind==='clerk'?(submitted?'clerk-inbox':'clerk-reports'):kind==='treasury'?(submitted?'treasury-inbox':'treasury-reports'):'reports'
  const path=`/cdsdac/${base}${kind==='programme'?'':`/${encodeURIComponent(report.id)}`}`
  await client.query(`INSERT INTO notifications (id,officer_id,title,message,path,period_id)
    SELECT gen_random_uuid()::text,recipients.officer_id,$1,$2,$3,$4 FROM (
      SELECT DISTINCT a.officer_id FROM role_assignments a JOIN officers o ON o.id=a.officer_id
      LEFT JOIN congregations c ON c.id=a.church_id
      WHERE a.status='Active' AND o.status='Active' AND a.officer_id<>$5 AND a.role=ANY($6::text[])
      AND (a.role='system-admin' OR COALESCE(a.district_id,c.district_id)=COALESCE($7::text,(SELECT district_id FROM congregations WHERE id=$8)))
      AND ($9::boolean OR a.church_id IS NOT DISTINCT FROM $8::text)
      AND (a.role NOT IN ('local-department-leader','district-department-leader') OR a.department_id=$10)
    ) recipients`,[title,message,path,period,req.auth.officerId,roles,report.district_id || req.assignment.district_id || null,report.church_id || null,submitted,report.department_id || null])
}
