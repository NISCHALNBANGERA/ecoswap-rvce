import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftRight, ImagePlus, Save, UploadCloud, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createProduct,
  getProductById,
  updateProduct,
} from '../services/productService';
import {
  uploadProductImages,
  validateImageFiles,
} from '../services/storageService';
import { CATEGORIES, CONDITIONS, isValidPhone } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';

export default function SellProductPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const { currentUser, userProfile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState('Good');
  const [description, setDescription] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [allowBarter, setAllowBarter] = useState(false);
  const [swapWantedItem, setSwapWantedItem] = useState('');
  const [swapBalanceAmount, setSwapBalanceAmount] = useState('0');

  const [existingImageUrls, setExistingImageUrls] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditMode && userProfile?.phone) {
      setContactPhone((prev) => prev || userProfile.phone);
    }
  }, [isEditMode, userProfile]);

  useEffect(() => {
    if (!isEditMode) return;
    let active = true;

    async function loadProduct() {
      try {
        const product = await getProductById(id);
        if (!product) {
          if (active) setError('Listing not found.');
          return;
        }
        if (product.sellerId !== currentUser?.uid) {
          if (active) setError('You are not authorized to edit this listing.');
          return;
        }
        if (active) {
          setName(product.name || '');
          setCategory(product.category || CATEGORIES[0].id);
          setPrice(String(product.price ?? ''));
          setCondition(product.condition || 'Good');
          setDescription(product.description || '');
          setContactPhone(product.sellerPhone || userProfile?.phone || '');
          setIsFeatured(Boolean(product.isFeatured));
          setAllowBarter(Boolean(product.allowBarter));
          setSwapWantedItem(product.swapWantedItem || '');
          setSwapBalanceAmount(String(product.swapBalanceAmount ?? 0));
          setExistingImageUrls(product.imageUrls || []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load listing.');
      } finally {
        if (active) setLoadingInitial(false);
      }
    }

    loadProduct();
    return () => {
      active = false;
    };
  }, [id, isEditMode, currentUser, userProfile]);

  useEffect(() => {
    return () => {
      newPreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newPreviews]);

  const handleFileSelect = (e) => {
    setError('');
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const totalCount = existingImageUrls.length + newFiles.length + selected.length;
    if (totalCount > 5) {
      setError('Maximum 5 product photographs allowed.');
      return;
    }

    try {
      validateImageFiles(selected);
      const previews = selected.map((file) => URL.createObjectURL(file));
      setNewFiles((prev) => [...prev, ...selected]);
      setNewPreviews((prev) => [...prev, ...previews]);
    } catch (err) {
      setError(err.message);
    }
    e.target.value = '';
  };

  const removeExistingImage = (idx) => {
    setExistingImageUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeNewFile = (idx) => {
    URL.revokeObjectURL(newPreviews[idx]);
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError('Please enter a valid selling price in INR (₹0 or above).');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please provide a clear description (at least 10 characters).');
      return;
    }
    if (!isValidPhone(contactPhone)) {
      setError('Please enter a valid 10-digit contact number.');
      return;
    }
    if (existingImageUrls.length + newFiles.length === 0) {
      setError('Please upload at least one photograph of the product.');
      return;
    }
    const numericSwapBalance = Number(swapBalanceAmount || 0);
    if (allowBarter) {
      if (swapWantedItem.trim().length < 2) {
        setError('Please enter the product you want in exchange for barter (e.g., Arduino Uno).');
        return;
      }
      if (Number.isNaN(numericSwapBalance) || numericSwapBalance < 0) {
        setError('Barter balance amount must be ₹0 or greater.');
        return;
      }
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      let uploadedUrls = [];
      if (newFiles.length > 0) {
        uploadedUrls = await uploadProductImages(
          newFiles,
          currentUser.uid,
          setUploadProgress
        );
      }

      const finalImages = [...existingImageUrls, ...uploadedUrls];
      const sellerName =
        userProfile?.name || currentUser.displayName || currentUser.email.split('@')[0];

      if (isEditMode) {
        await updateProduct(id, currentUser.uid, {
          name,
          category,
          price: numericPrice,
          condition,
          description,
          imageUrls: finalImages,
          isFeatured,
          allowBarter,
          swapWantedItem,
          swapBalanceAmount: numericSwapBalance,
          sellerName,
          sellerEmail: currentUser.email,
          sellerPhone: contactPhone,
        });
        toast.success('Product listing updated!');
      } else {
        await createProduct({
          sellerId: currentUser.uid,
          sellerName,
          sellerEmail: currentUser.email,
          sellerPhone: contactPhone,
          name,
          description,
          category,
          price: numericPrice,
          condition,
          imageUrls: finalImages,
          isFeatured,
          allowBarter,
          swapWantedItem,
          swapBalanceAmount: numericSwapBalance,
        });
        toast.success('Product listed on EcoSwap RVCE!');
      }

      navigate('/seller-dashboard');
    } catch (err) {
      setError(err.message || 'Failed to save listing.');
      toast.error(err.message || 'Failed to save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) return <LoadingSpinner label="Loading listing details..." />;

  return (
    <div className="section-sm">
      <div className="container" style={{ maxWidth: 780 }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 className="section-title">
            {isEditMode ? 'Edit Product Listing' : 'Sell a Product on Campus'}
          </h1>
          <p className="section-subtitle">
            Give your electronics, components, calculators, or engineering books a second life at RVCE.
          </p>
        </div>

        <div className="card">
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {/* Image Upload */}
            <div className="form-group">
              <label className="form-label">Product Photographs (1 to 5 images, max 5 MB each)</label>
              <label className="upload-zone" style={{ display: 'block' }}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                  disabled={submitting}
                />
                <ImagePlus size={30} color="var(--primary)" style={{ margin: '0 auto 0.5rem' }} />
                <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                  Click to upload product photos
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  JPG, PNG, WebP supported • Clear well-lit photos help sell faster
                </div>
              </label>

              {(existingImageUrls.length > 0 || newPreviews.length > 0) && (
                <div className="preview-grid">
                  {existingImageUrls.map((url, idx) => (
                    <div key={`existing-${idx}`} className="preview-item">
                      <img src={url} alt={`Product ${idx + 1}`} />
                      <button
                        type="button"
                        className="preview-remove"
                        onClick={() => removeExistingImage(idx)}
                        aria-label="Remove image"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  {newPreviews.map((url, idx) => (
                    <div key={`new-${idx}`} className="preview-item">
                      <img src={url} alt={`New upload ${idx + 1}`} />
                      <button
                        type="button"
                        className="preview-remove"
                        onClick={() => removeNewFile(idx)}
                        aria-label="Remove image"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prod-name">Product Name</label>
              <input
                id="prod-name"
                type="text"
                className="form-control"
                placeholder="e.g., Casio fx-991EX Scientific Calculator / Arduino Uno Kit"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="prod-category">Category</label>
                <select
                  id="prod-category"
                  className="form-control"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prod-condition">Condition</label>
                <select
                  id="prod-condition"
                  className="form-control"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                >
                  {CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>{cond}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prod-price">Selling Price (₹ INR)</label>
                <input
                  id="prod-price"
                  type="number"
                  min="0"
                  step="1"
                  className="form-control"
                  placeholder="e.g., 650"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
                <div className="form-hint">Enter 0 if giving away for free</div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prod-desc">Product Description</label>
              <textarea
                id="prod-desc"
                rows={4}
                className="form-control"
                placeholder="Describe age, working condition, included accessories, edition/semester relevance, etc."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prod-phone">Seller Contact Number</label>
              <input
                id="prod-phone"
                type="tel"
                className="form-control"
                placeholder="10-digit mobile / WhatsApp number"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                required
              />
              <div className="form-hint">
                Only visible to verified @rvce.edu.in students for campus pickup coordination.
              </div>
            </div>

            <div
              style={{
                background: 'var(--bg-subtle)',
                border: '1px solid #bbf7d0',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                marginBottom: '1.15rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <input
                  id="prod-barter"
                  type="checkbox"
                  checked={allowBarter}
                  onChange={(e) => setAllowBarter(e.target.checked)}
                  style={{ width: 17, height: 17, accentColor: 'var(--primary)' }}
                />
                <label
                  htmlFor="prod-barter"
                  style={{ fontSize: '0.94rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary-dark)' }}
                >
                  <ArrowLeftRight size={16} /> Open to Barter / Item Exchange (+ Minimal Balance ₹)
                </label>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.35rem 0 0' }}>
                Example: Selling an <strong>ESP32</strong>? Accept an <strong>Arduino Uno + ₹150</strong> minimal balance from the buyer!
              </p>

              {allowBarter && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem', marginTop: '0.9rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="swap-wanted">Required Exchange Product</label>
                    <input
                      id="swap-wanted"
                      type="text"
                      className="form-control"
                      placeholder="e.g., Arduino Uno / Casio Calculator"
                      value={swapWantedItem}
                      onChange={(e) => setSwapWantedItem(e.target.value)}
                      required={allowBarter}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="swap-balance">Minimal Balance Amount (₹ INR)</label>
                    <input
                      id="swap-balance"
                      type="number"
                      min="0"
                      step="1"
                      className="form-control"
                      placeholder="e.g., 150 (0 for even swap)"
                      value={swapBalanceAmount}
                      onChange={(e) => setSwapBalanceAmount(e.target.value)}
                    />
                    <div className="form-hint">Buyer gives the item + this ₹ balance to match value</div>
                  </div>
                </div>
              )}
            </div>

            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <input
                id="prod-featured"
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                style={{ width: 17, height: 17, accentColor: 'var(--primary)' }}
              />
              <label htmlFor="prod-featured" style={{ fontSize: '0.9rem', fontWeight: 500, cursor: 'pointer' }}>
                Feature this item in the Homepage Featured Products showcase
              </label>
            </div>

            {submitting && uploadProgress > 0 && uploadProgress < 100 && (
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.84rem', marginBottom: '0.3rem', color: 'var(--primary)' }}>
                  Uploading images: {uploadProgress}%
                </div>
                <div style={{ height: 8, background: 'var(--bg-subtle)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${uploadProgress}%`, background: 'var(--primary)', transition: 'width 0.2s' }} />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {isEditMode ? <Save size={18} /> : <UploadCloud size={18} />}
              {submitting
                ? 'Saving Listing...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Publish Listing on EcoSwap RVCE'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
