import { GOOGLE_RATING, GOOGLE_REVIEWS_OVER, GOOGLE_REVIEWS_URL } from "./google-profile";
import styles from "./google-rating.module.css";

/** Nota de DocYa en Google con enlace a la ficha. Hereda el color del texto donde se coloca. */
export default function GoogleRating({ english = false, className = "" }: { english?: boolean; className?: string }) {
  const rating = GOOGLE_RATING.toLocaleString(english ? "en-US" : "es-AR", { minimumFractionDigits: 1 });
  return (
    <a className={`${styles.rating} ${className}`} href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer">
      <span className={styles.stars} aria-hidden="true">★★★★★</span>
      <span className={styles.copy}>
        <strong>{english ? `${rating} on Google` : `${rating} en Google`}</strong>
        <span className={styles.count}>{english ? `Over ${GOOGLE_REVIEWS_OVER} reviews` : `Más de ${GOOGLE_REVIEWS_OVER} reseñas`}</span>
      </span>
      <span className={styles.arrow} aria-hidden="true">›</span>
    </a>
  );
}
