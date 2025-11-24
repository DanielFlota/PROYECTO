import React, { useState } from 'react';

const StarRating = ({ rating, setRating, readOnly = false }) => {
  const [hover, setHover] = useState(0);

  return (
    <div className="star-rating">
      {[...Array(5)].map((star, index) => {
        const ratingValue = index + 1;

        return (
          <button
            type="button"
            key={index}
            className={readOnly ? "star-button-readonly" : "star-button"}
            onClick={() => !readOnly && setRating(ratingValue)}
            onMouseEnter={() => !readOnly && setHover(ratingValue)}
            onMouseLeave={() => !readOnly && setHover(ratingValue)}
            disabled={readOnly}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              cursor: readOnly ? 'default' : 'pointer',
              fontSize: '2rem', // Tamaño de la estrella
              padding: '0 2px',
              color: ratingValue <= (hover || rating) ? "#ffc107" : "#e4e5e9", // Amarillo o Gris
              transition: 'color 0.2s'
            }}
          >
            ★
          </button>
        );
      })}
    </div>
  );
};

export default StarRating;