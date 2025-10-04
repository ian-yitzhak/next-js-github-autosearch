'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface GitHubUser {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  type: string;
  name?: string;
  bio?: string;
  followers?: number;
  public_repos?: number;
}

interface SearchResponse {
  total_count: number;
  items: GitHubUser[];
}

export default function Home() {
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState<GitHubUser[]>([]);
  const [suggestions, setSuggestions] = useState<GitHubUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchSuggestions = useCallback(async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      return;
    }

    try {
      const response = await fetch(`/api/search?username=${encodeURIComponent(query)}`);
      if (!response.ok) return;

      const data: SearchResponse = await response.json();
      setSuggestions(data.items?.slice(0, 8) || []);
      setShowSuggestions(true);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(searchTerm);
    }, 300);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [searchTerm, fetchSuggestions]);

  const handleSearch = async (query?: string) => {
    const searchQuery = query || searchTerm;

    if (!searchQuery.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError('');
    setUsers([]);
    setShowSuggestions(false);

    try {
      const response = await fetch(`/api/search?username=${encodeURIComponent(searchQuery)}`);

      if (!response.ok) {
        let message = 'Failed to fetch users';

        try {
          const errorData = await response.json();
          if (errorData && typeof errorData.error === 'string') {
            message = errorData.error;
          }
        } catch (parseError) {
          console.error('Failed to parse error response', parseError);
        }

        throw new Error(message);
      }

      const data: SearchResponse = await response.json();
      setUsers(data.items || []);

      if (data.items.length === 0) {
        setError('No users found');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred while searching';
      setError(message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectSuggestion = (user: GitHubUser) => {
    setSearchTerm(user.login);
    setShowSuggestions(false);
    handleSearch(user.login);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <svg className="w-10 h-10 text-gray-900" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
            </svg>
            <h1 className="text-4xl font-bold text-gray-900">
              GitHub User Search
            </h1>
          </div>
          <p className="text-gray-600 text-lg">
            Search and discover GitHub users
          </p>
        </div>

        {/* Search Form */}
        <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="mb-8">
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                placeholder="Enter username..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm text-center"
              />

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                  {suggestions.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => selectSuggestion(user)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
                    >
                      <img
                        src={user.avatar_url}
                        alt={user.login}
                        className="w-10 h-10 rounded-full"
                        loading="lazy"
                      />
                      <div className="text-left flex-1">
                        <p className="text-gray-900 font-medium">{user.login}</p>
                        <p className="text-gray-500 text-sm">{user.type}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-lg shadow-sm transition-colors"
            >
              {loading ? (
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : 'Search'}
            </button>
          </div>
        </form>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        {/* User Grid */}
        {users.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {users.map((user) => (
              <a
                key={user.id}
                href={user.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white border border-gray-200 rounded-lg p-6 hover:border-blue-500 hover:shadow-md transition-all"
              >
                <div className="flex flex-col items-center text-center">
                  <img
                    src={user.avatar_url}
                    alt={user.login}
                    className="w-16 h-16 rounded-full mb-3 object-cover"
                    loading="lazy"
                  />
                  <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate w-full text-sm">
                    {user.login}
                  </h3>
                  <p className="text-gray-500 text-xs mt-1">{user.type}</p>
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-16">
            <div className="w-12 h-12 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        )}
      </div>
    </div>
  );
}
