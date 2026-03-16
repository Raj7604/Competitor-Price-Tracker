import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { 
  useGetProducts, 
  useGetPlatforms, 
  useGetPrices,
  useCreateProduct, 
  useCreatePrice,
  useUpdatePrice,
  getGetProductsQueryKey,
  getGetPricesQueryKey
} from "@workspace/api-client-react";
import { Plus, Edit2, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

export default function Admin() {
  const [activeTab, setActiveTab] = useState<'products' | 'prices'>('products');
  const queryClient = useQueryClient();

  // Data
  const { data: products = [] } = useGetProducts();
  const { data: platforms = [] } = useGetPlatforms();
  const { data: prices = [] } = useGetPrices();

  // Mutations
  const createProduct = useCreateProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey() });
        setProductForm({ name: "", category: "" });
        setFormState(prev => ({ ...prev, productSuccess: true }));
        setTimeout(() => setFormState(prev => ({ ...prev, productSuccess: false })), 3000);
      }
    }
  });

  const createPrice = useCreatePrice({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPricesQueryKey() });
        setPriceForm({ productId: 0, platformId: 0, price: "" });
        setFormState(prev => ({ ...prev, priceSuccess: true }));
        setTimeout(() => setFormState(prev => ({ ...prev, priceSuccess: false })), 3000);
      }
    }
  });

  const updatePrice = useUpdatePrice({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPricesQueryKey() });
        setEditingPriceId(null);
      }
    }
  });

  // Local Form States
  const [productForm, setProductForm] = useState({ name: "", category: "" });
  const [priceForm, setPriceForm] = useState({ productId: 0, platformId: 0, price: "" });
  const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState("");
  const [formState, setFormState] = useState({ productSuccess: false, priceSuccess: false });

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name) return;
    createProduct.mutate({ data: { name: productForm.name, category: productForm.category } });
  };

  const handleCreatePrice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceForm.productId || !priceForm.platformId || !priceForm.price) return;
    createPrice.mutate({ 
      data: { 
        productId: priceForm.productId, 
        platformId: priceForm.platformId, 
        price: parseFloat(priceForm.price) 
      } 
    });
  };

  const handleUpdatePrice = (id: number) => {
    if (!editingPriceValue) return;
    updatePrice.mutate({ 
      id, 
      data: { price: parseFloat(editingPriceValue) } 
    });
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Data Management</h1>
          <p className="text-muted-foreground mt-1">Add or modify products and platform pricing entries.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 p-1 bg-muted/50 rounded-xl w-fit border border-border/50">
          <button
            onClick={() => setActiveTab('products')}
            className={`px-6 py-2.5 rounded-lg font-semibold transition-all ${
              activeTab === 'products' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Products
          </button>
          <button
            onClick={() => setActiveTab('prices')}
            className={`px-6 py-2.5 rounded-lg font-semibold transition-all ${
              activeTab === 'prices' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Prices
          </button>
        </div>

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <div className="bg-card p-6 rounded-3xl border border-border shadow-sm sticky top-24">
                <h3 className="text-xl font-display font-bold mb-6">Add New Product</h3>
                <form onSubmit={handleCreateProduct} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Product Name</label>
                    <input 
                      type="text" 
                      value={productForm.name}
                      onChange={e => setProductForm(p => ({ ...p, name: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20"
                      placeholder="e.g., Atta 5kg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Category <span className="text-muted-foreground font-normal">(Optional)</span></label>
                    <input 
                      type="text" 
                      value={productForm.category}
                      onChange={e => setProductForm(p => ({ ...p, category: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20"
                      placeholder="e.g., Staples"
                    />
                  </div>
                  <button 
                    type="submit" 
                    disabled={createProduct.isPending}
                    className="w-full mt-4 flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3 rounded-xl font-bold shadow-md hover:bg-primary/90 transition-all active:scale-95 disabled:opacity-70"
                  >
                    {createProduct.isPending ? "Adding..." : <><Plus className="w-4 h-4" /> Add Product</>}
                  </button>
                  
                  {formState.productSuccess && (
                    <div className="flex items-center gap-2 text-[hsl(var(--success))] bg-[hsl(var(--success))]/10 p-3 rounded-xl mt-4">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="font-semibold text-sm">Product added successfully</span>
                    </div>
                  )}
                </form>
              </div>
            </div>

            <div className="lg:col-span-2 bg-card rounded-3xl border border-border shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/30">
                    <tr>
                      <th className="px-6 py-4 font-semibold">ID</th>
                      <th className="px-6 py-4 font-semibold">Name</th>
                      <th className="px-6 py-4 font-semibold">Category</th>
                      <th className="px-6 py-4 font-semibold text-right">Added On</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {products.map(product => (
                      <tr key={product.id} className="hover:bg-muted/20">
                        <td className="px-6 py-4 text-muted-foreground">#{product.id}</td>
                        <td className="px-6 py-4 font-semibold text-foreground">{product.name}</td>
                        <td className="px-6 py-4">
                          {product.category && <span className="px-2 py-1 bg-accent text-primary rounded-md text-xs">{product.category}</span>}
                        </td>
                        <td className="px-6 py-4 text-muted-foreground text-right">{format(new Date(product.createdAt), "MMM d, yyyy")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PRICES TAB */}
        {activeTab === 'prices' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <div className="bg-card p-6 rounded-3xl border border-border shadow-sm sticky top-24">
                <h3 className="text-xl font-display font-bold mb-6">Log New Price</h3>
                <form onSubmit={handleCreatePrice} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Product</label>
                    <select 
                      value={priceForm.productId}
                      onChange={e => setPriceForm(p => ({ ...p, productId: Number(e.target.value) }))}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20"
                      required
                    >
                      <option value="">Select a product...</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Platform</label>
                    <select 
                      value={priceForm.platformId}
                      onChange={e => setPriceForm(p => ({ ...p, platformId: Number(e.target.value) }))}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20"
                      required
                    >
                      <option value="">Select a platform...</option>
                      {platforms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Price (₹)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={priceForm.price}
                      onChange={e => setPriceForm(p => ({ ...p, price: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20"
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <button 
                    type="submit" 
                    disabled={createPrice.isPending}
                    className="w-full mt-4 flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3 rounded-xl font-bold shadow-md hover:bg-primary/90 transition-all active:scale-95 disabled:opacity-70"
                  >
                    {createPrice.isPending ? "Logging..." : <><Plus className="w-4 h-4" /> Log Price</>}
                  </button>

                  {formState.priceSuccess && (
                    <div className="flex items-center gap-2 text-[hsl(var(--success))] bg-[hsl(var(--success))]/10 p-3 rounded-xl mt-4">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="font-semibold text-sm">Price logged successfully</span>
                    </div>
                  )}
                </form>
              </div>
            </div>

            <div className="lg:col-span-2 bg-card rounded-3xl border border-border shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/30">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Product</th>
                      <th className="px-6 py-4 font-semibold">Platform</th>
                      <th className="px-6 py-4 font-semibold text-right">Price</th>
                      <th className="px-6 py-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {prices.map(price => (
                      <tr key={price.id} className="hover:bg-muted/20">
                        <td className="px-6 py-4 font-medium">{price.productName}</td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-1 bg-accent text-primary rounded-md text-xs">{price.platformName}</span>
                        </td>
                        <td className="px-6 py-4 text-right font-display font-bold">
                          {editingPriceId === price.id ? (
                            <input 
                              type="number" 
                              value={editingPriceValue}
                              onChange={e => setEditingPriceValue(e.target.value)}
                              className="w-24 text-right px-2 py-1 rounded border border-border focus:outline-none focus:ring-2 focus:ring-primary/20"
                              autoFocus
                            />
                          ) : (
                            `₹${price.price.toFixed(2)}`
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {editingPriceId === price.id ? (
                            <div className="flex items-center justify-end gap-2">
                              <button 
                                onClick={() => handleUpdatePrice(price.id)}
                                disabled={updatePrice.isPending}
                                className="text-[hsl(var(--success))] font-bold text-xs bg-[hsl(var(--success))]/10 px-3 py-1.5 rounded-lg hover:bg-[hsl(var(--success))]/20"
                              >
                                {updatePrice.isPending ? "..." : "Save"}
                              </button>
                              <button 
                                onClick={() => setEditingPriceId(null)}
                                className="text-muted-foreground font-semibold text-xs hover:text-foreground px-2"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => {
                                setEditingPriceId(price.id);
                                setEditingPriceValue(price.price.toString());
                              }}
                              className="inline-flex items-center justify-center p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}
