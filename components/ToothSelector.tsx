
import React from 'react';

interface ToothSelectorProps {
  selectedTeeth: string[];
  onSelectionChange: (selectedTeeth: string[]) => void;
}

const ToothSelector: React.FC<ToothSelectorProps> = ({ selectedTeeth, onSelectionChange }) => {
  const quadrants = {
    UR: 'Upper Right',
    UL: 'Upper Left',
    LR: 'Lower Right',
    LL: 'Lower Left',
  };

  const handleToothClick = (quadrant: string, tooth: number) => {
    const toothId = `${quadrant}${tooth}`;
    const newSelection = selectedTeeth.includes(toothId)
      ? selectedTeeth.filter(t => t !== toothId)
      : [...selectedTeeth, toothId];
    onSelectionChange(newSelection);
  };

  const renderQuadrant = (quadrant: 'UR' | 'UL' | 'LR' | 'LL') => {
    const teeth = Array.from({ length: 8 }, (_, i) => i + 1);
    const isUpper = quadrant.startsWith('U');
    const isLeft = quadrant.endsWith('L');
    
    // Reverse for left side to mirror correctly
    if (isLeft) teeth.reverse();

    return (
      <div className={`flex ${isUpper ? 'flex-col' : 'flex-col-reverse'}`}>
        <div className={`flex ${isLeft ? 'flex-row-reverse' : 'flex-row'}`}>
          {teeth.map(tooth => {
            const toothId = `${quadrant}${tooth}`;
            const isSelected = selectedTeeth.includes(toothId);
            return (
              <button
                key={toothId}
                type="button"
                onClick={() => handleToothClick(quadrant, tooth)}
                className={`w-8 h-8 flex items-center justify-center m-0.5 border rounded
                  ${isSelected
                    ? 'bg-blue-500 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}
                  transition-colors duration-150`}
              >
                {tooth}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 bg-white rounded-lg border border-slate-200 inline-block">
        <div className="flex justify-center">
            {/* Upper Jaw */}
            <div className="flex">
                {renderQuadrant('UR')}
                <div className="w-px bg-slate-300 mx-1"></div>
                {renderQuadrant('UL')}
            </div>
        </div>
        <div className="h-px bg-slate-300 my-1"></div>
        <div className="flex justify-center">
             {/* Lower Jaw */}
             <div className="flex">
                {renderQuadrant('LR')}
                <div className="w-px bg-slate-300 mx-1"></div>
                {renderQuadrant('LL')}
            </div>
        </div>
    </div>
  );
};

export default ToothSelector;
