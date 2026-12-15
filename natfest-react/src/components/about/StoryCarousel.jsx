import React from 'react'
import { useState, useEffect, useRef, useCallback } from 'react'
import styles from '../../styles/StoryCarousel.module.css'

const AUTOPLAY_INTERVAL_MS = 5000
const SWIPE_THRESHOLD_PX = 50

/**
 * Builds a resized Sanity CDN URL for an image asset.
 */
function buildImageUrl(url, width) {
  return `${url}?w=${width}&fit=max&auto=format`
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Auto-scrolling image carousel for the About page story.
 * Pauses on hover/focus, supports prev/next buttons, dot navigation,
 * arrow keys and swipe. Autoplay is off when the user prefers reduced motion.
 *
 * Props:
 *  - images: array of { _key, url, alt }
 */
function StoryCarousel({ images }) {
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [interacting, setInteracting] = useState(false)
  const touchStartX = useRef(null)

  const count = images.length

  const goTo = useCallback(
    (index) => setCurrent(((index % count) + count) % count),
    [count]
  )
  const next = useCallback(() => goTo(current + 1), [current, goTo])
  const prev = useCallback(() => goTo(current - 1), [current, goTo])

  // Autoplay
  useEffect(() => {
    if (!playing || interacting || count < 2) return
    const id = setTimeout(next, AUTOPLAY_INTERVAL_MS)
    return () => clearTimeout(id)
  }, [playing, interacting, count, next])

  // Preload the next image so it is ready when the slide moves in
  useEffect(() => {
    if (count < 2) return
    const nextImage = images[(current + 1) % count]
    const img = new window.Image()
    img.src = buildImageUrl(nextImage.url, 1200)
  }, [current, count, images])

  function handleKeyDown(e) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      prev()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      next()
    }
  }

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX
    setInteracting(true)
  }

  function handleTouchEnd(e) {
    if (touchStartX.current !== null) {
      const delta = e.changedTouches[0].clientX - touchStartX.current
      if (delta > SWIPE_THRESHOLD_PX) prev()
      else if (delta < -SWIPE_THRESHOLD_PX) next()
    }
    touchStartX.current = null
    setInteracting(false)
  }

  function handleBlur(e) {
    if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false)
  }

  if (count === 0) return null

  const hasMultiple = count > 1

  return (
    <section
      className={styles.carousel}
      aria-roledescription="carousel"
      aria-label="Our story"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocus={() => setInteracting(true)}
      onBlur={handleBlur}
      onKeyDown={hasMultiple ? handleKeyDown : undefined}
    >
      <div
        className={styles.viewport}
        onTouchStart={hasMultiple ? handleTouchStart : undefined}
        onTouchEnd={hasMultiple ? handleTouchEnd : undefined}
      >
        <div
          className={styles.track}
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {images.map((image, index) => (
            <div
              key={image._key || index}
              className={styles.slide}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              aria-hidden={index !== current}
            >
              <img
                src={buildImageUrl(image.url, 1200)}
                srcSet={`${buildImageUrl(image.url, 600)} 600w, ${buildImageUrl(image.url, 1200)} 1200w, ${buildImageUrl(image.url, 1600)} 1600w`}
                sizes="(max-width: 660px) 100vw, 660px"
                alt={image.alt || ''}
                className={styles.image}
                loading={index === 0 ? 'eager' : 'lazy'}
                draggable="false"
              />
            </div>
          ))}
        </div>

        {hasMultiple && (
          <>
            <button
              type="button"
              className={`${styles.navButton} ${styles.prevButton}`}
              onClick={prev}
              aria-label="Previous image"
            >
              &#8249;
            </button>
            <button
              type="button"
              className={`${styles.navButton} ${styles.nextButton}`}
              onClick={next}
              aria-label="Next image"
            >
              &#8250;
            </button>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.playButton}
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause carousel' : 'Play carousel'}
          >
            {playing ? '❚❚' : '▶'}
          </button>

          <div className={styles.dots}>
            {images.map((image, index) => (
              <button
                key={image._key || index}
                type="button"
                className={`${styles.dot} ${index === current ? styles.dotActive : ''}`}
                onClick={() => goTo(index)}
                aria-label={`Go to image ${index + 1}`}
                aria-current={index === current ? 'true' : undefined}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

export default StoryCarousel
