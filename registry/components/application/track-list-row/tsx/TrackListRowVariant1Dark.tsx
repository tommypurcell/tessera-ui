export type TrackDark = {
  id: string
  title: string
  artist: string
  duration: string
  playing?: boolean
}

export type TrackListRowVariant1DarkProps = {
  tracks: TrackDark[]
  onSelect?: (id: string) => void
}

/**
 * Copy-and-own Tailwind component. Track list where each row shows its index,
 * swapping to a play icon on hover (or a playing indicator when active),
 * title, artist, and duration. The currently playing track is highlighted.
 */
export function TrackListRowVariant1Dark({ tracks, onSelect }: TrackListRowVariant1DarkProps) {
  return (
    <ol className="flex flex-col">
      {tracks.map((track, index) => (
        <li
          key={track.id}
          onClick={() => onSelect?.(track.id)}
          className={`group flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 ${track.playing ? 'bg-gray-800' : 'hover:bg-gray-800'}`}
        >
          <span className={`relative flex w-5 shrink-0 items-center justify-center text-sm ${track.playing ? 'text-blue-300' : 'text-gray-500'}`}>
            {track.playing ? (
              <svg aria-hidden="true" className="size-3.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" d="M6 5v14M12 5v14M18 5v14" />
              </svg>
            ) : (
              <>
                <span className="group-hover:hidden">{index + 1}</span>
                <svg aria-hidden="true" className="hidden size-4 text-white group-hover:block" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </>
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className={`truncate text-sm font-medium ${track.playing ? 'text-blue-300' : 'text-white'}`}>{track.title}</p>
            <p className="truncate text-xs text-gray-400">{track.artist}</p>
          </div>
          <span className={`shrink-0 font-mono text-xs ${track.playing ? 'text-blue-300' : 'text-gray-500'}`}>{track.duration}</span>
        </li>
      ))}
    </ol>
  )
}

/** @deprecated Use `TrackListRowVariant1Dark`. Kept so existing imports keep working. */
export const TrackListRowDark = TrackListRowVariant1Dark
