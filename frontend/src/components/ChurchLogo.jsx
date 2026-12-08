import { CHURCH_LOGOS, CHURCH_NAME } from '../config/church'

export default function ChurchLogo({ variant = 'standard', className = '' }) {
  return <img src={CHURCH_LOGOS[variant]} alt={`${CHURCH_NAME} Logo`} className={className} />
}
