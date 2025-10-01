/**
 * Live Captions Component
 * 
 * Displays real-time transcription with speaker labels.
 */

import React, { useEffect, useRef } from 'react';

interface Caption {
  id: string;
  text: string;
  speaker?: string;
  isFinal: boolean;
  timestamp: number;
}

interface LiveCaptionsProps {
  captions: Caption[];
  isVisible: boolean;
  position: 'top' | 'bottom';
}

export const LiveCaptions: React.FC<LiveCaptionsProps> = ({
  captions,
  isVisible,
  position,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScroll = useRef(true);

  // Auto-scroll to bottom when new captions arrive
  useEffect(() => {
    if (shouldAutoScroll.current && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [captions]);

  // Detect manual scrolling
  const handleScroll = () => {
    if (!containerRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
    shouldAutoScroll.current = isAtBottom;
  };

  if (!isVisible) return null;

  const finalCaptions = captions.filter((c) => c.isFinal);
  const partialCaption = captions.find((c) => !c.isFinal);

  return (
    <div
      className={`fixed left-0 right-0 z-50 px-4 ${
        position === 'top' ? 'top-0 pt-4' : 'bottom-0 pb-4'
      }`}
    >
      <div className="max-w-4xl mx-auto bg-black/80 backdrop-blur-md rounded-lg shadow-2xl border border-white/10">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-white text-sm font-medium">Live Captions</span>
          </div>
          <div className="text-xs text-gray-400">
            {finalCaptions.length} segment{finalCaptions.length !== 1 && 's'}
          </div>
        </div>

        {/* Captions */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="max-h-64 overflow-y-auto px-4 py-3 space-y-3 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent"
        >
          {finalCaptions.length === 0 && !partialCaption && (
            <div className="text-center text-gray-400 py-8">
              Waiting for speech...
            </div>
          )}

          {/* Final captions */}
          {finalCaptions.slice(-10).map((caption) => (
            <div key={caption.id} className="animate-fade-in">
              {caption.speaker && (
                <div className="text-xs text-blue-400 font-medium mb-1">
                  {caption.speaker}
                </div>
              )}
              <div className="text-white text-base leading-relaxed">
                {caption.text}
              </div>
            </div>
          ))}

          {/* Partial/interim caption */}
          {partialCaption && (
            <div className="opacity-60 italic">
              {partialCaption.speaker && (
                <div className="text-xs text-blue-400 font-medium mb-1">
                  {partialCaption.speaker}
                </div>
              )}
              <div className="text-white text-base leading-relaxed">
                {partialCaption.text}
              </div>
            </div>
          )}
        </div>

        {/* Footer hint */}
        {!shouldAutoScroll.current && (
          <div className="px-4 py-2 border-t border-white/10 text-center">
            <button
              onClick={() => {
                shouldAutoScroll.current = true;
                if (containerRef.current) {
                  containerRef.current.scrollTop = containerRef.current.scrollHeight;
                }
              }}
              className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
            >
              ↓ Jump to latest
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
        .scrollbar-thin {
          scrollbar-width: thin;
        }
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }
        .scrollbar-thumb-white\\/20::-webkit-scrollbar-thumb {
          background-color: rgba(255, 255, 255, 0.2);
          border-radius: 3px;
        }
        .scrollbar-track-transparent::-webkit-scrollbar-track {
          background-color: transparent;
        }
      `}</style>
    </div>
  );
};

