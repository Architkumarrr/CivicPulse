import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, LockKeyhole, Mail, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuthStore } from '../store/authStore';

export default function Login() {
  const { loginUser } = useAuthStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await loginUser(email, password);
      navigate('/dashboard');
    } catch (err) {
      console.error('Could not log in to the citizen account:', err);
      setError(err instanceof Error ? err.message : 'Could not log in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050d0a] flex flex-col justify-center relative overflow-hidden">
      <Navbar />
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute inset-0 aurora-bg opacity-30 pointer-events-none" />

      <main className="relative z-10 max-w-md w-full mx-auto px-6 py-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="glass-strong rounded-3xl p-8 border border-[#1D9E75]/30 shadow-2xl relative"
        >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-[3px] bg-gradient-to-r from-[#1D9E75] to-[#00FF88] rounded-full" />

          <div className="text-center mb-7">
            <div className="w-12 h-12 rounded-2xl bg-[#1D9E75]/15 border border-[#1D9E75]/35 flex items-center justify-center mx-auto mb-4 text-[#00FF88]">
              <Sparkles size={22} />
            </div>
            <h1 className="font-grotesk font-extrabold text-2xl text-text-primary">Welcome back</h1>
            <p className="text-text-tertiary text-xs mt-2">Log in to your CivicPulse account</p>
          </div>

          {error && <p role="alert" className="mb-5 text-center text-xs text-red-500">{error}</p>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block space-y-1.5">
              <span className="text-[10px] font-mono tracking-widest text-[#00FF88] uppercase font-bold">EMAIL ADDRESS</span>
              <span className="relative block">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#061410] rounded-xl pl-10 pr-4 py-3 text-xs text-text-primary placeholder-text-tertiary border border-[#1D9E75]/20 focus:border-[#00FF88]/40 outline-none transition-all"
                />
              </span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[10px] font-mono tracking-widest text-[#00FF88] uppercase font-bold">PASSWORD</span>
              <span className="relative block">
                <LockKeyhole size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  className="w-full bg-[#061410] rounded-xl pl-10 pr-4 py-3 text-xs text-text-primary border border-[#1D9E75]/20 focus:border-[#00FF88]/40 outline-none transition-all"
                />
              </span>
            </label>

            <motion.button
              disabled={loading}
              type="submit"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3.5 bg-[#1D9E75] hover:bg-[#00FF88] hover:text-black font-grotesk font-bold uppercase tracking-wider text-xs rounded-xl text-white btn-glow flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>LOG IN <ArrowRight size={14} /></>
              )}
            </motion.button>
          </form>

          <p className="text-text-tertiary text-[10px] text-center mt-6">
            New to CivicPulse? <Link to="/signup" className="text-[#00FF88] hover:underline">Create an account</Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
}
