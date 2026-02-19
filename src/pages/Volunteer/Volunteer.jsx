import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import CustomCursor from '../../components/CustomCursor/CustomCursor'
import PaymentManagement from '../../components/Admin/PaymentManagement'
import QRScanner from '../QRScanner'
import EnteredStudents from '../../components/Volunteer/EnteredStudents'
import './Volunteer.css'

const Volunteer = () => {
  const [activeTab, setActiveTab] = useState('scan')
  const navigate = useNavigate()

  useEffect(() => {
    const isAdminAuthenticated = localStorage.getItem('adminAuthenticated')
    const adminRole = localStorage.getItem('adminRole')

    if (isAdminAuthenticated !== 'true' || adminRole !== 'volunteer') {
      navigate('/login/volunteer')
    }
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem('adminAuthenticated')
    localStorage.removeItem('adminLoginEmail')
    localStorage.removeItem('adminRole')
    navigate('/')
  }

  return (
    <div className="volunteer-dashboard">
      <CustomCursor />
      <div className="hex-grid-overlay" />

      <header className="volunteer-header">
        <div className="volunteer-header-content">
          <div className="volunteer-logo">
            <Link to="/">
              <span className="logo-main">REFRESKO</span>
              <span className="logo-year">2026</span>
            </Link>
          </div>

          <div className="volunteer-title">
            <h1>VOLUNTEER DESK</h1>
            <p>Gate pass scanning and entry checks</p>
          </div>

          <button className="volunteer-logout-btn interactive" onClick={handleLogout}>
            <span>LOGOUT</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
          </button>
        </div>
      </header>

      <nav className="volunteer-nav">
        <div className="volunteer-nav-container">
          <motion.button
            className={`nav-tab interactive ${activeTab === 'scan' ? 'active' : ''}`}
            onClick={() => setActiveTab('scan')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Scan Gate Pass
          </motion.button>
          <motion.button
            className={`nav-tab interactive ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveTab('payments')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Payment Proofs
          </motion.button>
          <motion.button
            className={`nav-tab interactive ${activeTab === 'entered' ? 'active' : ''}`}
            onClick={() => setActiveTab('entered')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Entered Students
          </motion.button>
        </div>
      </nav>

      <main className="volunteer-content">
        <AnimatePresence mode="wait">
          {activeTab === 'scan' && (
            <motion.div
              key="scan"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <QRScanner embedded />
            </motion.div>
          )}

          {activeTab === 'payments' && (
            <motion.div
              key="payments"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <PaymentManagement readOnly />
            </motion.div>
          )}

          {activeTab === 'entered' && (
            <motion.div
              key="entered"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <EnteredStudents />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}

export default Volunteer
