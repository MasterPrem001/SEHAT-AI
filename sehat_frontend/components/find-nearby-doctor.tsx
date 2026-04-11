"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MapPin, Clock, Navigation, Loader, Search } from "lucide-react"

interface DoctorResult {
  place_name: string
  formatted_address: string
  distance_km?: number
  type?: string
  specialties?: string[]
  phone?: string
}

export function FindNearbyDoctor() {
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [userLocation, setUserLocation] = useState<{
    lat: number
    lng: number
    name?: string
  } | null>(null)
  const [error, setError] = useState<string>("")
  const [results, setResults] = useState<DoctorResult[]>([])

  // Get user location on mount
  useEffect(() => {
    console.log("[Gemini] Getting user location...")
    setIsLoading(true)

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          }
          console.log("[Gemini] Location found:", loc)
          setUserLocation(loc)
          setIsLoading(false)
        },
        (error) => {
          console.log("[Gemini] Location access denied, using default location (Delhi)")
          setUserLocation({ lat: 28.61, lng: 77.23, name: "Delhi" })
          setIsLoading(false)
        }
      )
    } else {
      console.log("[Gemini] Geolocation not supported, using default location")
      setUserLocation({ lat: 28.61, lng: 77.23, name: "Delhi" })
      setIsLoading(false)
    }
  }, [])

  // Search for nearby doctors using Gemini
  const handleSearch = async () => {
    if (!searchInputRef.current?.value) {
      setError("Please enter what you're looking for (e.g., 'Hospital', 'Doctor', 'Clinic')")
      return
    }

    if (!userLocation) {
      setError("Location not available")
      return
    }

    setIsSearching(true)
    setError("")
    setResults([])
    console.log("[Gemini] Searching for:", searchInputRef.current.value)

    try {
      const query = searchInputRef.current.value
      const locationName = userLocation.name || `${userLocation.lat.toFixed(2)}, ${userLocation.lng.toFixed(2)}`

      console.log("[Gemini] Calling Gemini API...")

      const response = await fetch("/api/gemini/search-doctors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          location: locationName,
          latitude: userLocation.lat,
          longitude: userLocation.lng,
        }),
      })

      const data = await response.json()
      console.log("[Gemini] Response:", JSON.stringify(data, null, 2))

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`)
      }

      if (data.results && data.results.length > 0) {
        setResults(data.results)
        setSelectedDoctor(data.results[0])
        setError("")
        console.log("[Gemini] Found", data.results.length, "results")
      } else {
        setError("No results found. Please try a different search term.")
      }
    } catch (err) {
      console.error("[Gemini] Search error:", err)
      setError(`Search failed: ${err instanceof Error ? err.message : "Unknown error"}`)
    } finally {
      setIsSearching(false)
    }
  }


  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const handleOpenInMaps = () => {
    if (selectedDoctor?.formatted_address) {
      const url = `https://www.google.com/maps/search/${encodeURIComponent(selectedDoctor.place_name + " " + selectedDoctor.formatted_address)}`
      window.open(url, "_blank")
    }
  }

  return (
    <Card className="w-full">
      <CardHeader className="border-b">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 text-blue-600" />
          <CardTitle>Find Nearby Doctors</CardTitle>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          Search for doctors, hospitals, and clinics near you using AI
        </p>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-6">
          {/* Status Information */}
          <div className="text-xs text-muted-foreground space-y-1 p-3 bg-secondary rounded-lg">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${userLocation ? "bg-green-500" : "bg-yellow-500"}`}></span>
              <span>
                Location: {userLocation ? `✓ ${userLocation.name || `${userLocation.lat.toFixed(2)}, ${userLocation.lng.toFixed(2)}`}` : "Getting..."}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              <span>AI: ✓ Google Gemini</span>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <p className="text-sm text-red-800 dark:text-red-100">
                <strong>Error:</strong> {error}
              </p>
            </div>
          )}

          {/* Search Input Section */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Search for Doctors & Healthcare</label>
            <div className="flex gap-2">
              <input
                ref={searchInputRef}
                type="text"
                id="doctor-search"
                name="doctor-search"
                className="flex-1 px-4 py-3 border border-input rounded-lg bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="e.g., Hospital, Cardiologist, Emergency Clinic..."
                autoComplete="off"
                onKeyPress={handleKeyPress}
                disabled={!userLocation}
              />
              <Button
                onClick={handleSearch}
                disabled={!userLocation || isSearching}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                size="sm"
              >
                {isSearching ? (
                  <Loader className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-1" />
                    Search
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {isLoading
                ? "Getting your location..."
                : userLocation
                ? "Press Enter or click Search to find nearby healthcare facilities"
                : "Initializing..."}
            </p>
          </div>

          {/* Results List */}
          {results.length > 0 && (
            <div className="space-y-3">
              <label className="text-sm font-medium">Found {results.length} Results</label>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {results.map((result, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedDoctor(result)}
                    className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                      selectedDoctor === result
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
                        : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
                    }`}
                  >
                    <div className="font-semibold text-sm">{result.place_name}</div>
                    <div className="text-xs text-muted-foreground">{result.type || "Healthcare Facility"}</div>
                    {result.distance_km && (
                      <div className="text-xs font-medium text-blue-600">
                        {result.distance_km} km away
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Selected Doctor Details */}
          {selectedDoctor && (
            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 space-y-4">
              <div className="space-y-3">
                <div className="flex gap-3 items-start">
                  <MapPin className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-blue-900 dark:text-blue-100 break-words">
                      {selectedDoctor.place_name}
                    </h3>
                    <p className="text-sm text-blue-700 dark:text-blue-200 break-words">
                      {selectedDoctor.formatted_address}
                    </p>
                    {selectedDoctor.type && (
                      <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                        Type: {selectedDoctor.type}
                      </p>
                    )}
                    {selectedDoctor.specialties && selectedDoctor.specialties.length > 0 && (
                      <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                        Specialties: {selectedDoctor.specialties.join(", ")}
                      </p>
                    )}
                  </div>
                </div>

                {selectedDoctor.distance_km && (
                  <div className="flex gap-3 items-center ml-8">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span className="text-sm text-blue-700 dark:text-blue-200">
                      <strong>{selectedDoctor.distance_km.toFixed(1)} km</strong> away
                      <span className="ml-2">
                        (~{Math.ceil((selectedDoctor.distance_km / 20) * 60)} min drive)
                      </span>
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  onClick={handleOpenInMaps}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  size="sm"
                >
                  <Navigation className="w-4 h-4 mr-2" />
                  Open in Google Maps
                </Button>
                <Button
                  onClick={() => {
                    setSelectedDoctor(null)
                    if (searchInputRef.current) {
                      searchInputRef.current.value = ""
                    }
                  }}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  New Search
                </Button>
              </div>
            </div>
          )}

          {/* Info Message */}
          {!selectedDoctor && results.length === 0 && !error && (
            <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-700 rounded-lg p-4">
              <p className="text-sm text-amber-800 dark:text-amber-100">
                💡 <strong>Tip:</strong> Try searching for "Hospital", "Doctor", "Emergency", or a specific specialty like "Cardiologist"
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
