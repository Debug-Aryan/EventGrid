import { Route, Routes } from 'react-router-dom';

function HomePlaceholder() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">EventGrid</h1>
        <p className="mt-2 text-sm text-slate-400">Event Ticket Booking System</p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePlaceholder />} />
    </Routes>
  );
}
