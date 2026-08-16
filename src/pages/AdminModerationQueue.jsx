import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, MessageSquare } from 'lucide-react'

export default function AdminModerationQueue() {
  const { user } = useAuth()
  const [kudos, setKudos] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchKudos()
  }, [])

  const fetchKudos = async () => {
    try {
      const { data, error } = await supabase
        .from('kudos')
        .select(`
          id,
          message,
          is_visible,
          moderation_reason,
          created_at,
          sender:sender_id(email),
          recipient:recipient_id(email)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      if (data) setKudos(data)
    } catch (err) {
      console.error('Error fetching kudos:', err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleVisibility = async (kudoId, currentVisibility) => {
    const reason = !currentVisibility ? null : window.prompt('Reason for hiding this kudos:')
    
    if (currentVisibility && reason === null) return // cancelled

    try {
      const { error } = await supabase
        .from('kudos')
        .update({
          is_visible: !currentVisibility,
          moderated_by: user.id,
          moderated_at: new Date().toISOString(),
          moderation_reason: reason
        })
        .eq('id', kudoId)

      if (error) throw error
      
      // Refresh list
      fetchKudos()
    } catch (err) {
      alert('Error updating kudos: ' + err.message)
    }
  }

  if (loading) return <div className="p-8">Loading queue...</div>

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Moderation Queue</h1>
            <p className="text-gray-500 mt-1">Manage public kudos visibility</p>
          </div>
          <Link to="/" className="text-indigo-600 hover:text-indigo-800 font-medium text-sm">
            &larr; Back to Dashboard
          </Link>
        </div>

        <div className="bg-white shadow-sm rounded-lg overflow-hidden border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Content</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sender &rarr; Recipient</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {kudos.map((item) => (
                <tr key={item.id} className={!item.is_visible ? 'bg-red-50' : ''}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {item.is_visible ? (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        Visible
                      </span>
                    ) : (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                        Hidden
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 line-clamp-2">{item.message}</div>
                    {!item.is_visible && item.moderation_reason && (
                      <div className="text-xs text-red-600 mt-1 font-medium">
                        Reason: {item.moderation_reason}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{item.sender?.email}</div>
                    <div className="text-sm text-gray-500">{item.recipient?.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => toggleVisibility(item.id, item.is_visible)}
                      className={`inline-flex items-center px-3 py-1 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${
                        item.is_visible 
                          ? 'bg-red-600 hover:bg-red-700' 
                          : 'bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {item.is_visible ? (
                        <><EyeOff className="w-4 h-4 mr-1" /> Hide</>
                      ) : (
                        <><Eye className="w-4 h-4 mr-1" /> Restore</>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {kudos.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              No kudos found.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
