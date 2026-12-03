import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DisplayScreen, Product } from '../types';
import { cn } from '../lib/utils';
import { Maximize, Minimize, X } from 'lucide-react';

interface DigitalSignageViewerProps {
  screenConfig: DisplayScreen;
  products: Product[];
  onClose?: () => void;
}

export function DigitalSignageViewer({ screenConfig, products, onClose }: DigitalSignageViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (screenConfig.type === 'rotating' && screenConfig.items.length > 1) {
      const durationMs = Math.max(1000, (screenConfig.durationSeconds || 5) * 1000); // safety fallback
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % screenConfig.items.length);
      }, durationMs);
      return () => clearInterval(interval);
    }
  }, [screenConfig]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } catch (err) {
        console.error("Error attempting to enable fullscreen:", err);
      }
    } else {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  const theme = screenConfig.theme;
  const currentItem = screenConfig.items[currentIndex];

  const bgUrl = theme.backgroundImage || '';
  const isVideoBg = bgUrl.toLowerCase().match(/\.(mp4|webm|ogg)$/) !== null;

  const getYouTubeId = (url: string) => {
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?\s]+)/);
    return match ? match[1] : null;
  };
  const youtubeId = getYouTubeId(bgUrl);

  if (!currentItem && screenConfig.items.length === 0) {
    return (
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ backgroundColor: theme.backgroundColor, color: theme.textColor, fontFamily: theme.fontFamily }}
      >
        <h1 className="text-4xl font-bold">Pantalla sin contenido</h1>
        {onClose && (
          <button onClick={onClose} className="absolute top-4 right-4 p-4 opacity-50 hover:opacity-100">
            <X size={32} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{ 
        backgroundColor: theme.backgroundColor, 
        color: theme.textColor, 
        fontFamily: theme.fontFamily,
        backgroundImage: bgUrl && !isVideoBg && !youtubeId ? `url(${bgUrl})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Background YouTube */}
      {youtubeId && (
        <div className="absolute inset-0 z-0 overflow-hidden opacity-40 pointer-events-none">
          <iframe
            className="absolute top-1/2 left-1/2 w-[100vw] h-[56.25vw] min-h-[100vh] min-w-[177.77vh] -translate-x-1/2 -translate-y-1/2"
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&loop=1&playlist=${youtubeId}&controls=0&showinfo=0&rel=0`}
            allow="autoplay; encrypted-media"
            frameBorder="0"
          />
        </div>
      )}
      {/* Background Video */}
      {isVideoBg && (
        <video 
          autoPlay 
          loop 
          muted 
          playsInline 
          className="absolute inset-0 w-full h-full object-cover z-0 opacity-40 pointer-events-none"
          src={bgUrl}
        />
      )}
      {/* Background Dark Overlay for better contrast if image/video exists */}
      {bgUrl && (
        <div className="absolute inset-0 bg-black/40 z-0 pointer-events-none" style={{ mixBlendMode: 'multiply' }} />
      )}

      {/* Controls */}
      <div className="absolute top-4 right-4 z-50 flex gap-4 opacity-0 hover:opacity-100 transition-opacity duration-300">
        <button onClick={toggleFullscreen} className="p-3 bg-black/50 text-white rounded-full hover:bg-black/80 backdrop-blur">
          {isFullscreen ? <Minimize size={24} /> : <Maximize size={24} />}
        </button>
        {onClose && (
           <button onClick={onClose} className="p-3 bg-black/50 text-white rounded-full hover:bg-red-500/80 backdrop-blur">
             <X size={24} />
           </button>
        )}
      </div>

      <div className="relative z-10 flex-1 flex">
        {screenConfig.type === 'rotating' ? (
           <AnimatePresence mode="wait">
             <motion.div 
               key={currentItem.id}
               initial={{ opacity: 0, x: 50, scale: 0.95 }}
               animate={{ opacity: 1, x: 0, scale: 1 }}
               exit={{ opacity: 0, x: -50, scale: 0.95 }}
               transition={{ duration: 0.8, ease: "easeInOut" }}
               className="flex-1 flex flex-col md:flex-row items-center justify-center p-12 md:p-24 gap-12"
             >
               {(() => {
                 let image = currentItem.imageUrl;
                 let title = currentItem.title;
                 let subtitle = currentItem.subtitle;
                 let price = currentItem.price;

                 if (currentItem.type === 'product' && currentItem.productId) {
                   const product = products.find(p => p.id === currentItem.productId);
                   if (product) {
                     image = image || product.imageUrl;
                     title = title || product.name;
                     subtitle = subtitle || product.description || '¡Prueba este increíble producto!';
                     price = price || product.price;
                   }
                 }

                 return (
                   <>
                     {image && (
                       <div className="flex-1 w-full max-w-2xl">
                         <motion.img 
                           src={image} 
                           alt={title} 
                           className="w-full h-auto max-h-[70vh] object-contain drop-shadow-2xl rounded-3xl"
                           initial={{ opacity: 0, y: 20 }}
                           animate={{ opacity: 1, y: 0 }}
                           transition={{ delay: 0.3 }}
                         />
                       </div>
                     )}
                     <div className="flex-1 flex flex-col justify-center items-start space-y-6">
                       {title && (
                         <h1 className="text-6xl md:text-8xl font-black tracking-tight leading-none drop-shadow-lg">
                           {title}
                         </h1>
                       )}
                       {subtitle && (
                         <p className="text-2xl md:text-4xl opacity-90 drop-shadow-md">
                           {subtitle}
                         </p>
                       )}
                       {price !== undefined && (
                         <div 
                           className="px-8 py-4 rounded-3xl text-4xl md:text-6xl font-black drop-shadow-xl mt-8"
                           style={{ backgroundColor: theme.primaryColor, color: theme.backgroundColor }}
                         >
                           ${price.toLocaleString('es-CL')}
                         </div>
                       )}
                     </div>
                   </>
                 );
               })()}
             </motion.div>
           </AnimatePresence>
        ) : (
          <div className="flex-1 p-12 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8 overflow-y-auto">
             {screenConfig.items.map((item) => {
                 let image = item.imageUrl;
                 let title = item.title;
                 let subtitle = item.subtitle;
                 let price = item.price;

                 if (item.type === 'product' && item.productId) {
                   const product = products.find(p => p.id === item.productId);
                   if (product) {
                     image = image || product.imageUrl;
                     title = title || product.name;
                     subtitle = subtitle || product.description;
                     price = price || product.price;
                   }
                 }
                 
                 return (
                   <div key={item.id} className="flex flex-col bg-black/20 backdrop-blur-md rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
                     {image ? (
                        <div className="aspect-square w-full p-6">
                          <img src={image} alt={title} className="w-full h-full object-contain drop-shadow-lg" />
                        </div>
                     ) : (
                        <div className="aspect-square w-full bg-black/10 flex items-center justify-center p-6 text-center">
                          <span className="text-2xl font-bold opacity-50">{title}</span>
                        </div>
                     )}
                     <div className="p-6 flex-1 flex flex-col">
                       <h3 className="text-2xl font-black leading-tight mb-2">{title}</h3>
                       {subtitle && <p className="opacity-70 text-sm mb-4 flex-1 line-clamp-3">{subtitle}</p>}
                       {price !== undefined && (
                         <div className="text-3xl font-black mt-auto" style={{ color: theme.primaryColor }}>
                           ${price.toLocaleString('es-CL')}
                         </div>
                       )}
                     </div>
                   </div>
                 );
             })}
          </div>
        )}
      </div>
      
      {/* Progress Bar for Rotating */}
      {screenConfig.type === 'rotating' && screenConfig.items.length > 1 && (
        <div className="absolute bottom-0 left-0 h-2 bg-black/20 w-full z-20">
           <motion.div 
             key={currentIndex}
             className="h-full"
             style={{ backgroundColor: theme.primaryColor }}
             initial={{ width: '0%' }}
             animate={{ width: '100%' }}
             transition={{ duration: Math.max(1, screenConfig.durationSeconds || 5), ease: 'linear' }}
           />
        </div>
      )}
    </div>
  );
}
