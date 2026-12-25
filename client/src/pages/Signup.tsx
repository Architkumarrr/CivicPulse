import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuthStore } from '../store/authStore';
import { User, Mail, MapPin, Building, LockKeyhole, Sparkles, ArrowRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import { INDIA_LOCATIONS, citiesForState } from '../data/indiaLocations';

export default function Signup() {
  const { signUpUser } = useAuthStore();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState('Karnataka');
  const [city, setCity] = useState('Bengaluru');
  const [ward, setWard] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setLoading(true);
    setError(null);
    try {
      await signUpUser(name, email, password, state, city, ward);
      navigate('/dashboard');
    } catch (err) {
      console.error("Could not create the citizen account:", err);
      setError(err instanceof Error ? err.message : "Could not create the citizen account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050d0a] flex flex-col justify-center relative overflow-hidden">
      <Navbar />
      
      {/* Background aesthetics */}
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute inset-0 aurora-bg opacity-30 pointer-events-none" />
      <div className="absolute rounded-full blur-[100px] opacity-15 w-96 h-96 bg-[#00FF88]/10 top-1/4 left-1/4 pointer-events-none" />

      <div className="relative z-10 max-w-md w-full mx-auto px-6 py-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, cubicBezier: [0.23, 1, 0.32, 1] }}
          className="glass-strong rounded-3xl p-8 border border-[#1D9E75]/30 shadow-2xl relative"
        >
          {/* Neon Top Bar */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-[3px] bg-gradient-to-r from-[#1D9E75] to-[#00FF88] rounded-full" />

          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#1D9E75]/15 border border-[#1D9E75]/35 flex items-center justify-center mx-auto mb-4 text-[#00FF88]">
              <Sparkles size={22} className="animate-pulse" />
            </div>
            <h2 className="font-grotesk font-extrabold text-2xl text-text-primary">Create your account</h2>
            <p className="text-text-tertiary text-xs mt-1.5 font-sans">
              Sign up to report and track local issues
            </p>
          </div>

          {error && <p role="alert" className="mb-4 text-center text-[11px] text-red-300">{error}</p>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="signup-name" className="text-[10px] font-mono tracking-widest text-[#00FF88] uppercase font-bold">FULL NAME</label>
              <div className="relative">
                <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                <input
                  id="signup-name"
                  required
                  type="text"
                  placeholder="e.g. Rohan Deshmukh"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#061410] rounded-xl pl-10 pr-4 py-3 text-xs text-text-primary placeholder-text-tertiary border border-[#1D9E75]/20 focus:border-[#00FF88]/40 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-email" className="text-[10px] font-mono tracking-widest text-[#00FF88] uppercase font-bold">EMAIL ADDRESS</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                <input
                  id="signup-email"
                  required
                  type="email"
                  placeholder="e.g. rohan.d@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#061410] rounded-xl pl-10 pr-4 py-3 text-xs text-text-primary placeholder-text-tertiary border border-[#1D9E75]/20 focus:border-[#00FF88]/40 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-password" className="text-[10px] font-mono tracking-widest text-[#00FF88] uppercase font-bold">PASSWORD</label>
              <div className="relative">
                <LockKeyhole size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                <input
                  id="signup-password"
                  required
                  type="password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  className="w-full bg-[#061410] rounded-xl pl-10 pr-4 py-3 text-xs text-text-primary placeholder-text-tertiary border border-[#1D9E75]/20 focus:border-[#00FF88]/40 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="signup-state" className="text-[10px] font-mono tracking-widest text-[#00FF88] uppercase font-bold">STATE / UNION TERRITORY</label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                  <select
                    id="signup-state"
                    required
                    value={state}
                    onChange={(e) => { setState(e.target.value); setCity(citiesForState(e.target.value)[0] || ''); }}
                    className="w-full bg-[#061410] rounded-xl pl-10 pr-4 py-3 text-xs text-text-primary border border-[#1D9E75]/20 focus:border-[#00FF88]/40 outline-none transition-all appearance-none cursor-pointer"
                  >
                    {INDIA_LOCATIONS.map(location => <option key={location.state} value={location.state}>{location.state}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="signup-city" className="text-[10px] font-mono tracking-widest text-[#00FF88] uppercase font-bold">CITY</label>
                <div className="relative">
                  <Building size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                  <select
                    id="signup-city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-[#061410] rounded-xl pl-10 pr-4 py-3 text-xs text-text-primary border border-[#1D9E75]/20 focus:border-[#00FF88]/40 outline-none transition-all appearance-none cursor-pointer"
                  >
                    {citiesForState(state).map(locationCity => <option key={locationCity} value={locationCity}>{locationCity}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-ward" className="text-[10px] font-mono tracking-widest text-[#00FF88] uppercase font-bold">MUNICIPAL WARD</label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                  <input
                    id="signup-ward"
                    required
                    type="text"
                    placeholder="e.g. Ward H-West"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full bg-[#061410] rounded-xl pl-10 pr-4 py-3 text-xs text-text-primary placeholder-text-tertiary border border-[#1D9E75]/20 focus:border-[#00FF88]/40 outline-none transition-all"
                  />
                </div>
              </div>
              </div>
            </div>

            <motion.button
              disabled={loading}
              type="submit"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full mt-2 py-3.5 bg-[#1D9E75] hover:bg-[#00FF88] hover:text-black font-grotesk font-bold uppercase tracking-wider text-xs rounded-xl text-white btn-glow flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  CREATE ACCOUNT
                  <ArrowRight size={14} />
                </>
              )}
            </motion.button>

          </form>

          <p className="text-text-tertiary text-[10px] leading-relaxed text-center mt-6">
            Already have an account? <Link to="/login" className="text-[#00FF88] hover:underline">Log in</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
