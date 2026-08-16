import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Link, useNavigate } from 'react-router-dom'
import KudosForm from '../components/KudosForm'
import KudosFeed from '../components/KudosFeed'

export default function Dashboard() {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-indigo-600">Kudos System</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600 text-sm hidden sm:inline">{user?.email}</span>
              {isAdmin && (
                <Link 
                  to="/admin" 
                  className="px-3 py-1 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-md"
                >
                  Admin Queue
                </Link>
              )}
              <button
                onClick={handleSignOut}
                className="px-3 py-1 text-sm font-medium text-gray-700 hover:text-gray-900 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <KudosForm />
          </div>
          <div className="lg:col-span-2">
            <KudosFeed />
          </div>
        </div>
      </main>
    </div>
  )
}
