import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Send } from 'lucide-react'

export default function KudosForm() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [recipientId, setRecipientId] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('id, email')
      .neq('id', user.id)
    
    if (data) {
      setUsers(data)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    
    if (!recipientId) {
      setError('Please select a recipient')
      return
    }

    if (message.length > 500) {
      setError('Message cannot exceed 500 characters')
      return
    }

    setLoading(true)

    try {
      const { error: insertError } = await supabase
        .from('kudos')
        .insert({
          sender_id: user.id,
          recipient_id: recipientId,
          message: message
        })

      if (insertError) throw insertError

      setSuccess(true)
      setMessage('')
      setRecipientId('')
      // Small delay then reset success message
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Send Kudos</h2>
      
      {error && <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded">{error}</div>}
      {success && <div className="mb-4 text-sm text-green-600 bg-green-50 p-3 rounded">Kudos sent successfully!</div>}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
          <select
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            className="w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
          >
            <option value="">Select a colleague...</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.email}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            className="w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
            placeholder="Write a message of appreciation..."
            maxLength={500}
          />
          <div className="text-right text-xs text-gray-500 mt-1">
            {message.length}/500
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !recipientId || !message.trim()}
          className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Sending...' : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Send Kudos
            </>
          )}
        </button>
      </form>
    </div>
  )
}
