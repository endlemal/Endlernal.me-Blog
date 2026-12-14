export interface VideoPlayer {
  destroy: () => void
  pauseVideo: () => void
}

interface YouTube {
  Player: new (iframe: HTMLIFrameElement, options: {
    events: {
      onReady: () => void
      onError: (event: { data: number }) => void
      onStateChange: (event: { data: number }) => void
    }
  }) => VideoPlayer
}

let pending: Promise<YouTube> | undefined

// The bootstrap script loads another script. Only the API callback means Player is ready.
export function loadYouTube(): Promise<YouTube> {
  const host = window as Window & { YT?: YouTube, onYouTubeIframeAPIReady?: () => void }
  if (host.YT?.Player)
    return Promise.resolve(host.YT)
  if (pending)
    return pending

  pending = new Promise<YouTube>((resolve, reject) => {
    const script = document.createElement('script')
    const previous = host.onYouTubeIframeAPIReady
    const timer = setTimeout(failed, 10000)
    function cleanup() {
      clearTimeout(timer)
      script.onerror = null
      host.onYouTubeIframeAPIReady = previous
      pending = undefined
    }
    function failed() {
      cleanup()
      script.remove()
      reject(new Error('YouTube IFrame API unavailable'))
    }
    host.onYouTubeIframeAPIReady = () => {
      if (!host.YT?.Player)
        return failed()
      cleanup()
      resolve(host.YT)
      previous?.()
    }
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = failed
    document.head.append(script)
  })
  return pending
}
