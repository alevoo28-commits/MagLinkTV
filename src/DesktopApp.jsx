import { useState, useEffect } from 'react'
import { init } from '@noriginmedia/norigin-spatial-navigation'
import { useChannels } from './hooks/useChannels'
import { useEpg } from './hooks/useEpg'
import { DesktopLayout } from './components/desktop/DesktopLayout'
import { ImportListModal } from './components/ImportListModal'

export function DesktopApp() {
  const {
    channels, customChannels, addCustomChannels, clearCustomChannels,
    filteredChannels, activeFilter, setActiveFilter,
    searchQuery, setSearchQuery, recentIds, addRecent, clearRecents,
    toggleFavorite, isFavorite, favoriteIds,
  } = useChannels()

  const { epgData } = useEpg(channels)
  const [showImport, setShowImport] = useState(false)
  const [selectedChannel, setSelectedChannel] = useState(() => {
    const savedId = localStorage.getItem('xukitv_last_channel')
    if (savedId) {
      const ch = channels.find(c => c.id === savedId)
      if (ch) return ch
    }
    return channels[0] || null
  })

  useEffect(() => {
    // Inicializar navegación espacial solo para el mundo desktop
    init({
      debug: false,
      visualDebug: false,
    })
  }, [])

  // El botón "Agregar lista" de la barra de filtros abre la ventana de importación
  useEffect(() => {
    const open = () => setShowImport(true)
    window.addEventListener('open-import', open)
    return () => window.removeEventListener('open-import', open)
  }, [])

  const handleChannelClick = (channel) => {
    addRecent(channel.id)
    setSelectedChannel(channel)
    localStorage.setItem('xukitv_last_channel', channel.id)
  }

  const commonProps = {
    selectedChannel,
    channels, filteredChannels, epgData,
    recentIds, clearRecents,
    searchQuery, setSearchQuery,
    activeFilter, setActiveFilter,
    onChannelClick: handleChannelClick,
    toggleFavorite, isFavorite, favoriteIds,
  }

  return (
    <>
      <DesktopLayout {...commonProps} />
      {showImport && (
        <ImportListModal
          channels={channels}
          customCount={customChannels.length}
          onImport={addCustomChannels}
          onClearCustom={clearCustomChannels}
          onClose={() => setShowImport(false)}
        />
      )}
    </>
  )
}
