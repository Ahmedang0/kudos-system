import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function KudosFeed() {
  const [kudos, setKudos] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchKudos()

    // Subscribe to new kudos
    const subscription = supabase
      .channel('public:kudos')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kudos' }, () => {
        fetchKudos()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [])

  const fetchKudos = async () => {
    try {
      const { data, error } = await supabase
        .from('kudos')
        .select(`
          id,
          message,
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

  if (loading) return <div className="text-center py-8 text-gray-500">Loading feed...</div>

  if (kudos.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
        <h3 className="text-lg font-medium text-gray-900 mb-2">No kudos yet</h3>
        <p className="text-gray-500">Be the first to appreciate a colleague!</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Recent Kudos</h2>
      {kudos.map(item => (
        <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-800 text-lg mb-3">"{item.message}"</p>
              <div className="text-sm">
                <span className="font-semibold text-indigo-600">{item.sender?.email}</span>
                <span className="text-gray-500 mx-2">celebrated</span>
                <span className="font-semibold text-indigo-600">{item.recipient?.email}</span>
              </div>
            </div>
            <div className="text-xs text-gray-400">
              {new Date(item.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
