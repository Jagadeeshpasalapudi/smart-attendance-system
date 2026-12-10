
import { Users, CalendarCheck, Clock } from 'lucide-react'

const icons = {
  users: Users,
  calendar: CalendarCheck,
  clock: Clock,
}

export default function StatCard({ title, value = 0, type = 'users', subtitle }) {
  const Icon = icons[type] || Users

  return (
    <div className="bg-[#101625] border border-white/10 rounded-2xl p-6 hover:border-red-500/40 transition">
      <div className="flex justify-between items-center">
        <p className="text-gray-400 text-sm">{title}</p>
        <div className="bg-red-500/10 p-3 rounded-xl">
          <Icon size={21} className="text-red-400" />
        </div>
      </div>

      <h3 className="text-3xl font-bold mt-5">{value}</h3>

      {subtitle && (
        <p className="text-xs text-gray-500 mt-2">{subtitle}</p>
      )}
    </div>
  )
}
