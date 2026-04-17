import React from 'react';
import Lottie from 'lottie-react';
import animationData from './pencil.json';
/* eslint-disable */
const LottieComponent = () => {
  const defaultOptions = {
    loop: true,
    autoplay: true,
    animationData: animationData,
  };

  return (
    <div>
      <Lottie {...defaultOptions} style={{ height: 100, width: 100 }} />
    </div>
  );
};

export default LottieComponent;
