import React, { useState, useEffect } from 'react';
import { Music, Play, User, Calculator, Zap } from 'lucide-react';

const RunningPlaylistApp = () => {
  const [feet, setFeet] = useState('');
  const [inches, setInches] = useState('');
  const [minutes, setMinutes] = useState('');
  const [seconds, setSeconds] = useState('');
  const [cadence, setCadence] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [playlist, setPlaylist] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [accessToken, setAccessToken] = useState(null);

  // Spotify configuration
  const CLIENT_ID = '4bf45378998346d3b9554ac18a7d0889';
  const REDIRECT_URI = window.location.origin;
  const SCOPES = 'playlist-modify-public playlist-modify-private user-read-private user-read-email';
  
  // For development, you can also hardcode localhost:
  // const REDIRECT_URI = 'http://localhost:3000';

  // Calculate cadence based on height and target mile time
  const calculateCadence = () => {
    if (!feet || !minutes || !seconds) return;
    
    const heightInches = (parseFloat(feet) * 12) + parseFloat(inches || 0);
    const timeMinutes = parseFloat(minutes) + (parseFloat(seconds) / 60);
    
    // Estimate stride length based on height (rough approximation)
    const strideLength = heightInches * 0.43; // inches
    const strideLengthFeet = strideLength / 12;
    
    // Calculate speed in feet per minute
    const speedFeetPerMin = 5280 / timeMinutes; // 5280 feet in a mile
    
    // Calculate steps per minute (cadence)
    const stepsPerMin = speedFeetPerMin / strideLengthFeet;
    
    setCadence(Math.round(stepsPerMin));
  };

  // Spotify Authentication
  const handleSpotifyLogin = () => {
    const authUrl = `https://accounts.spotify.com/authorize?client_id=${CLIENT_ID}&response_type=token&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=${encodeURIComponent(SCOPES)}`;
    window.location.href = authUrl;
  };

  // Extract access token from URL after Spotify redirect
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const token = hash.substring(1).split('&').find(elem => elem.startsWith('access_token'));
      if (token) {
        const accessToken = token.split('=')[1];
        setAccessToken(accessToken);
        window.location.hash = '';
        fetchUserProfile(accessToken);
      }
    }
  }, []);

  // Fetch Spotify user profile
  const fetchUserProfile = async (token) => {
    try {
      const response = await fetch('/api/spotify-user', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const userData = await response.json();
      setUser(userData);
      setIsLoggedIn(true);
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  // Search for tracks with specific BPM
  const searchTracksByBPM = async (bpm, limit = 20) => {
    if (!accessToken) return [];
    
    try {
      // Search for popular running/workout tracks
      const response = await fetch(
        `/api/spotify-search?q=genre:electronic OR genre:pop OR genre:rock&limit=50`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );
      
      const data = await response.json();
      const tracks = data.tracks.items;
      
      // Get audio features to filter by tempo
      const trackIds = tracks.map(track => track.id).join(',');
      const featuresResponse = await fetch(
        `/api/spotify-features?ids=${trackIds}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );
      
      const featuresData = await featuresResponse.json();
      
      // Filter tracks by BPM (within 5 BPM range)
      const filteredTracks = tracks.filter((track, index) => {
        const features = featuresData.audio_features[index];
        return features && Math.abs(features.tempo - bpm) <= 5;
      });
      
      return filteredTracks.slice(0, limit);
    } catch (error) {
      console.error('Error searching tracks:', error);
      return [];
    }
  };

  // Generate playlist
  const generatePlaylist = async () => {
    if (!cadence) return;
    
    setIsGenerating(true);
    
    // For demo purposes, create mock playlist if not logged in
    if (!isLoggedIn) {
      const mockPlaylist = [
        { id: '1', name: 'Running Song 1', artists: [{ name: 'Artist 1' }], external_urls: { spotify: '#' } },
        { id: '2', name: 'Running Song 2', artists: [{ name: 'Artist 2' }], external_urls: { spotify: '#' } },
        { id: '3', name: 'Running Song 3', artists: [{ name: 'Artist 3' }], external_urls: { spotify: '#' } },
        { id: '4', name: 'Running Song 4', artists: [{ name: 'Artist 4' }], external_urls: { spotify: '#' } },
        { id: '5', name: 'Running Song 5', artists: [{ name: 'Artist 5' }], external_urls: { spotify: '#' } }
      ];
      setPlaylist(mockPlaylist);
    } else {
      const tracks = await searchTracksByBPM(cadence);
      setPlaylist(tracks);
    }
    
    setIsGenerating(false);
  };

  // Create Spotify playlist
  const createSpotifyPlaylist = async () => {
    if (!isLoggedIn || !user || playlist.length === 0) return;
    
    try {
      const trackUris = playlist.map(track => `spotify:track:${track.id}`);
      
      const response = await fetch('/api/spotify-playlist', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: user.id,
          name: `DeepStride Playlist - ${cadence} BPM`,
          description: `Perfect cadence playlist for your ${minutes}:${seconds.padStart(2, '0')} mile run`,
          tracks: trackUris
        })
      });
      
      const playlistData = await response.json();
      
      if (response.ok) {
        alert('Playlist created successfully in your Spotify account!');
      } else {
        throw new Error(playlistData.error);
      }
    } catch (error) {
      console.error('Error creating playlist:', error);
      alert('Error creating playlist. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 p-6" style={{ fontFamily: 'Sofia Pro, -apple-system, BlinkMacSystemFont, sans-serif' }}>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Sofia+Pro:wght@300;400;500;600;700&display=swap');
        `}
      </style>
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <Music className="w-10 h-10" />
            DeepStride
          </h1>
          <p className="text-gray-400 text-lg">Generate Spotify playlists that match your running cadence</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-2xl font-semibold text-white mb-6 flex items-center gap-2">
              <Calculator className="w-6 h-6" />
              Calculate Your Cadence
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-gray-300 mb-2 font-medium">Height</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <input
                      type="number"
                      value={feet}
                      onChange={(e) => setFeet(e.target.value)}
                      placeholder="5"
                      min="0"
                      max="8"
                      className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <p className="text-gray-400 text-sm mt-1 text-center">Feet</p>
                  </div>
                  <div>
                    <input
                      type="number"
                      value={inches}
                      onChange={(e) => setInches(e.target.value)}
                      placeholder="10"
                      min="0"
                      max="11"
                      className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <p className="text-gray-400 text-sm mt-1 text-center">Inches</p>
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-gray-300 mb-2 font-medium">Target Mile Time</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <select
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Min</option>
                      {Array.from({ length: 15 }, (_, i) => i + 4).map(min => (
                        <option key={min} value={min} className="bg-gray-700">{min}</option>
                      ))}
                    </select>
                    <p className="text-gray-400 text-sm mt-1 text-center">Minutes</p>
                  </div>
                  <div>
                    <select
                      value={seconds}
                      onChange={(e) => setSeconds(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Sec</option>
                      {Array.from({ length: 60 }, (_, i) => i).map(sec => (
                        <option key={sec} value={sec} className="bg-gray-700">{sec.toString().padStart(2, '0')}</option>
                      ))}
                    </select>
                    <p className="text-gray-400 text-sm mt-1 text-center">Seconds</p>
                  </div>
                </div>
              </div>
              
              <button
                onClick={calculateCadence}
                disabled={!feet || !minutes || !seconds}
                className="w-full bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Calculate Cadence
              </button>
              
              {cadence && (
                <div className="bg-gray-700 rounded-lg p-4 text-center border border-gray-600">
                  <p className="text-gray-300">Your optimal cadence:</p>
                  <p className="text-3xl font-bold text-white">{cadence} BPM</p>
                </div>
              )}
            </div>
          </div>

          {/* Spotify Section */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-2xl font-semibold text-white mb-6 flex items-center gap-2">
              <Music className="w-6 h-6" />
              Spotify Integration
            </h2>
            
            {!isLoggedIn ? (
              <div className="text-center space-y-4">
                <p className="text-gray-400">Connect your Spotify account to create personalized playlists</p>
                <button
                  onClick={handleSpotifyLogin}
                  className="bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center gap-2 mx-auto"
                >
                  <User className="w-5 h-5" />
                  Login with Spotify
                </button>
                
                <div className="mt-6">
                  <button
                    onClick={generatePlaylist}
                    disabled={!cadence || isGenerating}
                    className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 mx-auto"
                  >
                    <Zap className="w-5 h-5" />
                    {isGenerating ? 'Generating...' : 'Generate Demo Playlist'}
                  </button>
                  <p className="text-gray-500 text-sm mt-2">Generate a demo playlist without Spotify login</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-gray-700 rounded-lg p-4 border border-gray-600">
                  <p className="text-white font-medium">Welcome, {user?.display_name}!</p>
                  <p className="text-gray-400 text-sm">Connected to Spotify</p>
                </div>
                
                <button
                  onClick={generatePlaylist}
                  disabled={!cadence || isGenerating}
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 justify-center"
                >
                  <Play className="w-5 h-5" />
                  {isGenerating ? 'Generating...' : 'Generate Playlist'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Playlist Results */}
        {playlist.length > 0 && (
          <div className="mt-6 bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-semibold text-white">Generated Playlist ({cadence} BPM)</h3>
              {isLoggedIn && (
                <button
                  onClick={createSpotifyPlaylist}
                  className="bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                >
                  Add to Spotify
                </button>
              )}
            </div>
            
            <div className="space-y-2">
              {playlist.map((track, index) => (
                <div key={track.id} className="bg-gray-700 rounded-lg p-3 flex items-center justify-between border border-gray-600">
                  <div>
                    <p className="text-white font-medium">{track.name}</p>
                    <p className="text-gray-400 text-sm">{track.artists.map(artist => artist.name).join(', ')}</p>
                  </div>
                  {isLoggedIn && (
                    <a
                      href={track.external_urls.spotify}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-400 hover:text-green-300 transition-colors"
                    >
                      <Play className="w-5 h-5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RunningPlaylistApp;
