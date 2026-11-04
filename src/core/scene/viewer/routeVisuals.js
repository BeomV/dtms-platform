export function getRouteVisualSpec({
  variant = 'safety',
  routeColor = '',
  isSelected = false,
  highlightAllRoutes = false,
} = {}) {
  if (variant === 'safety') {
    return {
      yOffset: 0.165,
      color: highlightAllRoutes ? '#ff8787' : isSelected ? '#ff6b6b' : '#ff4d4d',
      opacity: highlightAllRoutes ? 1 : 0.94,
      lineWidth: highlightAllRoutes ? 12 : isSelected ? 10 : 9,
      bandWidth: highlightAllRoutes ? 1.18 : isSelected ? 1.02 : 0.92,
      markerSpacing: 1.4,
      markerSize: highlightAllRoutes ? 0.82 : 0.6,
      showMarkers: false,
    };
  }

  return {
    yOffset: 0.11,
    color: highlightAllRoutes ? '#ffffff' : isSelected ? '#ffffff' : routeColor || '#ffd54f',
    opacity: highlightAllRoutes ? 1 : 0.95,
    lineWidth: highlightAllRoutes ? 7 : isSelected ? 4 : 3,
    bandWidth: highlightAllRoutes ? 0.64 : isSelected ? 0.46 : 0.38,
    markerSpacing: 2.2,
    markerSize: highlightAllRoutes ? 0.82 : 0.42,
    markerWidth: highlightAllRoutes ? 0.42 : 0.22,
    markerLength: highlightAllRoutes ? 0.66 : 0.34,
    showMarkers: true,
  };
}
