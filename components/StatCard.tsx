
import React from 'react';
import Card from './Card';
import AnimatedCounter from './AnimatedCounter';

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  colorClass: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, colorClass }) => {
  return (
    <Card className="flex-1 min-w-[200px]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-slate-500 font-medium">{title}</p>
          <AnimatedCounter endValue={value} />
        </div>
        <div className={`p-3 rounded-full ${colorClass}`}>
          {icon}
        </div>
      </div>
    </Card>
  );
};

export default StatCard;
