/**
 * 后台2 首页 - 收款码管理
 * - 显示当前收款码
 * - 上传/清空收款码
 */
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { paymentApi } from '@/lib/api';
import { QrCode, Upload, CheckCircle2, Loader2, X, LogOut } from 'lucide-react';

const ADMIN2_TOKEN_KEY = 'admin2Token';

export default function Admin2Home() {
  const navigate = useNavigate();
  const [qrcode, setQrcode] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const token = localStorage.getItem(ADMIN2_TOKEN_KEY);
    if (!token) {
      navigate('/admin2/login', { replace: true });
      return;
    }
    loadQrcode();
  }, [navigate]);

  const loadQrcode = async () => {
    setLoading(true);
    try {
      const res = await paymentApi.getQrcode();
      if (res.success) {
        setQrcode(res.qrcode);
      }
    } catch (e) {
      setMessage('加载收款码失败：' + (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('图片过大，请选择小于 10MB 的图片');
      return;
    }
    try {
      setUploading(true);
      const dataUrl = await readFileAsDataURL(file);
      const res = await paymentApi.updateQrcode(dataUrl);
      if (res.success) {
        setQrcode(dataUrl);
        setMessage(res.message);
      } else {
        setMessage(res.message || '设置失败');
      }
    } catch (e) {
      setMessage('设置失败：' + (e as Error).message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClear = async () => {
    if (!confirm('确定清空收款码？')) return;
    try {
      const res = await paymentApi.updateQrcode('');
      if (res.success) {
        setQrcode('');
        setMessage(res.message);
      }
    } catch (e) {
      setMessage('清空失败：' + (e as Error).message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(ADMIN2_TOKEN_KEY);
    navigate('/admin2/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      {/* 顶部导航 */}
      <div className="flex justify-between items-center bg-white p-4 rounded shadow mb-6">
        <h1 className="text-xl font-bold">后台2 · 收款码管理</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="border px-4 py-2 rounded text-sm hover:bg-gray-50">
            返回前台
          </button>
          <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded text-sm">
            退出后台2
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* 当前收款码 */}
        <div className="bg-white rounded shadow p-6">
          <div className="flex items-center gap-2 mb-4">
            <QrCode size={18} className="text-blue-600" />
            <h2 className="text-lg font-semibold">当前收款码</h2>
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
              加载中...
            </div>
          ) : qrcode ? (
            <div className="text-center">
              <div className="bg-white border border-gray-200 rounded-xl p-4 inline-block">
                <img
                  src={qrcode}
                  alt="收款码"
                  className="w-full max-w-[200px] rounded-lg"
                  onError={(e) => {
                    const t = e.target as HTMLImageElement;
                    t.style.display = 'none';
                  }}
                />
              </div>
              <p className="text-sm text-gray-500 mt-3">买家将看到此收款码进行支付</p>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <QrCode size={40} className="mx-auto mb-2 opacity-40" />
              <p>暂无收款码</p>
              <p className="text-xs mt-1">请上传微信收款码图片</p>
            </div>
          )}
        </div>

        {/* 上传收款码 */}
        <div className="bg-white rounded shadow p-6">
          <div className="flex items-center gap-2 mb-4">
            <Upload size={18} className="text-blue-600" />
            <h2 className="text-lg font-semibold">上传收款码</h2>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full py-3 rounded-md bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  上传中...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  选择图片上传
                </>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {qrcode && (
              <button
                onClick={handleClear}
                className="w-full py-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 transition flex items-center justify-center gap-2"
              >
                <X className="w-4 h-4" />
                清空收款码
              </button>
            )}

            <div className="text-xs text-gray-400 space-y-1">
              <p>• 支持 JPG、PNG、GIF 格式</p>
              <p>• 图片大小限制：最大 10MB</p>
              <p>• 建议使用正方形二维码图片</p>
            </div>
          </div>
        </div>

        {message && (
          <div className={`p-4 rounded-lg text-sm flex items-center gap-2 ${message.includes('失败') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
            {message.includes('失败') ? (
              <X className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {message}
          </div>
        )}
      </div>
    </div>
  );
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
