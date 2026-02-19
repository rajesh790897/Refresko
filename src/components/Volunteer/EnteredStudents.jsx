import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { isSupabaseConfigured, supabase } from '../../lib/supabaseClient'
import './EnteredStudents.css'

const PAGE_SIZE = 40

const resolveEntry = (record) => {
  const day1 = record['1st_day'] ? new Date(record['1st_day']) : null
  const day2 = record['2nd_day'] ? new Date(record['2nd_day']) : null

  if (day1 && day2) {
    return day2 > day1
      ? { day: 'Day 2', at: day2.toISOString() }
      : { day: 'Day 1', at: day1.toISOString() }
  }

  if (day1) return { day: 'Day 1', at: day1.toISOString() }
  if (day2) return { day: 'Day 2', at: day2.toISOString() }
  return { day: 'Not Entered', at: '' }
}

const EnteredStudents = () => {
  const [students, setStudents] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('entered')
  const [currentPage, setCurrentPage] = useState(1)
  const deferredSearch = useDeferredValue(searchTerm)

  useEffect(() => {
    const fetchStudents = async () => {
      if (!isSupabaseConfigured || !supabase) {
        setStudents([])
        return
      }

      const pageSize = 1000
      let from = 0
      let allRows = []

      while (true) {
        const to = from + pageSize - 1
        const { data, error } = await supabase
          .from('students')
          .select('student_code, name, department, year, 1st_day, 2nd_day')
          .order('student_code', { ascending: true })
          .range(from, to)

        if (error) {
          setStudents([])
          return
        }

        if (!data || data.length === 0) {
          break
        }

        allRows = allRows.concat(data)
        if (data.length < pageSize) {
          break
        }

        from += pageSize
      }

      const mapped = allRows.map((row) => {
        const entry = resolveEntry(row)
        return {
          id: row.student_code || 'N/A',
          name: row.name || 'N/A',
          department: row.department || 'N/A',
          year: row.year || 'N/A',
          entryDay: entry.day,
          entryAt: entry.at
        }
      })

      setStudents(mapped)
    }

    fetchStudents()
  }, [])

  const filtered = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase()

    return students.filter((student) => {
      const matchesSearch =
        term.length === 0 ||
        student.id.toLowerCase().includes(term) ||
        student.name.toLowerCase().includes(term) ||
        student.department.toLowerCase().includes(term)

      const isEntered = student.entryAt !== ''
      const matchesStatus = filterStatus === 'all' || (filterStatus === 'entered' ? isEntered : !isEntered)

      return matchesSearch && matchesStatus
    })
  }, [students, deferredSearch, filterStatus])

  useEffect(() => {
    setCurrentPage(1)
  }, [deferredSearch, filterStatus])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const pageRows = filtered.slice(startIndex, startIndex + PAGE_SIZE)

  return (
    <div className="entered-students">
      <div className="entered-header">
        <div>
          <h2>Entered Students</h2>
          <p>See who has already entered the gate and when.</p>
        </div>
      </div>

      <div className="entered-filters">
        <div className="entered-search">
          <input
            type="text"
            placeholder="Search by name, student id, or department"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
        <div className="entered-status">
          <button
            type="button"
            className={filterStatus === 'entered' ? 'active' : ''}
            onClick={() => setFilterStatus('entered')}
          >
            Entered
          </button>
          <button
            type="button"
            className={filterStatus === 'not-entered' ? 'active' : ''}
            onClick={() => setFilterStatus('not-entered')}
          >
            Not Entered
          </button>
          <button
            type="button"
            className={filterStatus === 'all' ? 'active' : ''}
            onClick={() => setFilterStatus('all')}
          >
            All
          </button>
        </div>
      </div>

      <div className="entered-table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Year</th>
              <th>Entry Day</th>
              <th>Entry Time</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((student, index) => (
              <motion.tr
                key={student.id + index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.02 }}
              >
                <td>{student.id}</td>
                <td>{student.name}</td>
                <td>{student.department}</td>
                <td>{student.year}</td>
                <td>{student.entryDay}</td>
                <td>{student.entryAt ? new Date(student.entryAt).toLocaleString() : '-'}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <div className="entered-empty">No students found.</div>
      )}

      {filtered.length > 0 && (
        <div className="entered-pagination">
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

export default EnteredStudents
