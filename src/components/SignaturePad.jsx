import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';

const SignaturePad = forwardRef(({ 
  onSignatureChange, 
  width = 400, 
  height = 200,
  penColor = 'black',
  backgroundColor = 'white',
  className = ''
}, ref) => {
  const signatureRef = useRef(null);

  // Expor métodos para o componente pai
  useImperativeHandle(ref, () => ({
    clear: () => {
      if (signatureRef.current) {
        signatureRef.current.clear();
        if (onSignatureChange) {
          onSignatureChange('');
        }
      }
    },
    isEmpty: () => {
      return signatureRef.current ? signatureRef.current.isEmpty() : true;
    },
    toDataURL: (type = 'image/png') => {
      return signatureRef.current ? signatureRef.current.toDataURL(type) : '';
    },
    getCanvas: () => {
      return signatureRef.current ? signatureRef.current.getCanvas() : null;
    }
  }));

  const handleEnd = () => {
    if (signatureRef.current && onSignatureChange) {
      const dataURL = signatureRef.current.toDataURL();
      onSignatureChange(dataURL);
    }
  };

  return (
    <div className={`signature-pad-container ${className}`}>
      <SignatureCanvas
        ref={signatureRef}
        penColor={penColor}
        backgroundColor={backgroundColor}
        onEnd={handleEnd}
        canvasProps={{
          width: width,
          height: height,
          className: 'signature-canvas border border-gray-300 rounded'
        }}
      />
    </div>
  );
});

SignaturePad.displayName = 'SignaturePad';

export default SignaturePad;
