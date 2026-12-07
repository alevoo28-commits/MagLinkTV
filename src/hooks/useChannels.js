import { useState, useMemo, useEffect, useCallback } from 'react'
import baseChannels from '../data/demoChannels.json'
import { applyFilters, getRecentChannels, getChannelGroup } from '../utils/channelFilters'

const FILTER_MAP = {
  'Deportes':       'Deportes',
  'Películas':      'Películas',
  'Infantil':       'Infantiles',
  'Series y shows': 'Series y Entretenimiento',
  'Internacional':  'Internacional',
  'Música':         'Música',
  'Documentales':   'Documentales',
}

const CUSTOM_KEY = 'xukitv_custom_channels'

export function useChannels() {
  // Canales agregados desde el botón "Agregar lista" (guardados en el navegador)
  const [customChannels, setCustomChannels] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CUSTOM_KEY)) || []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(customChannels))
  }, [customChannels])

  const channels = useMemo(() => [...baseChannels, ...customChannels], [customChannels])

  const addCustomChannels = useCallback((list) => {
    if (list?.length) setCustomChannels(prev => [...prev, ...list])
  }, [])

  const clearCustomChannels = useCallback(() => setCustomChannels([]), [])

  const [activeFilter, setActiveFilter] = useState(() => {
    return localStorage.getItem('xukitv_last_filter') || 'Todos'
  })
  
  useEffect(() => {
    localStorage.setItem('xukitv_last_filter', activeFilter)
  }, [activeFilter])

  const [searchQuery, setSearchQuery]   = useState('')
  const [show18Plus, setShow18Plus]     = useState(true)
  const [recentIds, setRecentIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('xukitv_recents')) || []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('xukitv_recents', JSON.stringify(recentIds))
  }, [recentIds])

  const addRecent = useCallback((channelId) => {
    setRecentIds(prev => {
      return [channelId, ...prev.filter(id => id !== channelId)].slice(0, 20)
    })
  }, [])

  const clearRecents = useCallback(() => {
    setRecentIds([])
    localStorage.removeItem('xukitv_recents')
  }, [])

  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('xukitv_favorites')) || []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('xukitv_favorites', JSON.stringify(favoriteIds))
  }, [favoriteIds])

  const toggleFavorite = useCallback((channelId) => {
    setFavoriteIds(prev => 
      prev.includes(channelId) 
        ? prev.filter(id => id !== channelId) 
        : [...prev, channelId]
    )
  }, [])

  const isFavorite = useCallback((channelId) => favoriteIds.includes(channelId), [favoriteIds])

  const filteredChannels = useMemo(() => {
    if (activeFilter === 'Favoritos') {
      return channels.filter(ch => favoriteIds.includes(ch.id))
    }
    if (activeFilter === 'Recientes') {
      return getRecentChannels(channels, recentIds)
    }
    if (activeFilter === 'Locales y noticias') {
      const base = applyFilters(channels, { show18Plus, query: searchQuery })
      return base.filter(ch =>
        getChannelGroup(ch) === 'Locales' || getChannelGroup(ch) === 'Noticias'
      )
    }
    return applyFilters(channels, {
      group: FILTER_MAP[activeFilter] || null,
      query: searchQuery,
      show18Plus,
    })
  }, [channels, activeFilter, searchQuery, show18Plus, recentIds, favoriteIds])

  return {
    channels,
    customChannels,
    addCustomChannels,
    clearCustomChannels,
    filteredChannels,
    activeFilter,
    setActiveFilter,
    searchQuery,
    setSearchQuery,
    show18Plus,
    setShow18Plus,
    recentIds,
    addRecent,
    clearRecents,
    favoriteIds,
    toggleFavorite,
    isFavorite,
  }
}
