import './StorageIndicator.css';

interface StorageIndicatorProps {
  storageUsed: number;
  storageLimit: number;
}

export function StorageIndicator({ storageUsed, storageLimit }: StorageIndicatorProps) {
  const percentageUsed = (storageUsed / storageLimit) * 100;
  const remainingStorage = storageLimit - storageUsed;

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const getStorageStatus = (): 'low' | 'medium' | 'high' => {
    if (percentageUsed >= 90) return 'high';
    if (percentageUsed >= 70) return 'medium';
    return 'low';
  };

  const status = getStorageStatus();

  return (
    <div className="storage-indicator">
      <div className="storage-header">
        <span className="storage-label">Storage</span>
        <span className="storage-text">
          {formatBytes(storageUsed)} / {formatBytes(storageLimit)}
        </span>
      </div>
      <div className={`storage-bar storage-${status}`}>
        <div 
          className="storage-fill" 
          style={{ width: `${Math.min(percentageUsed, 100)}%` }}
        />
      </div>
      <div className="storage-remaining">
        {remainingStorage > 0 
          ? `${formatBytes(remainingStorage)} remaining`
          : 'Storage full'}
      </div>
    </div>
  );
}
