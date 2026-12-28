export default function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-[#F5F7FA] to-[#E8EEF7] px-6">
      <h1 className="text-2xl font-bold text-[#111827]">Batoni Staff</h1>
      <p className="text-sm text-[#6B7280] mt-1">База знаний для сотрудников</p>
      <div className="mt-6 w-9 h-9 border-4 border-blue-200 border-t-[#3B82F6] rounded-full animate-spin" />
      <p className="mt-3 text-xs text-slate-500">Загружаем базу знаний…</p>
    </div>
  )
}
