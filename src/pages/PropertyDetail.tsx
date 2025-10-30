import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase, Property, UserProfile } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { MapPin, TrendingUp, Bed, Bath, Maximize, ArrowLeft, Plus, Minus } from 'lucide-react';

export function PropertyDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [tokenAmount, setTokenAmount] = useState(1);
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (id) {
      fetchPropertyDetails();
    }
  }, [id]);

  useEffect(() => {
    if (user) {
      fetchUserProfile();
    }
  }, [user]);

  const fetchPropertyDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      setProperty(data);
    } catch (error) {
      console.error('Error fetching property:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;
      setUserProfile(data);
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const handlePurchase = async () => {
    if (!user || !property || !userProfile) {
      navigate('/login');
      return;
    }

    setError('');
    setSuccess('');
    setPurchasing(true);

    try {
      const totalCost = tokenAmount * property.price_per_token;

      if (totalCost > userProfile.balance) {
        throw new Error('Insufficient balance');
      }

      if (tokenAmount > property.available_tokens) {
        throw new Error('Not enough tokens available');
      }

      const newBalance = userProfile.balance - totalCost;
      const { error: balanceError } = await supabase
        .from('user_profiles')
        .update({ balance: newBalance })
        .eq('id', user.id);

      if (balanceError) throw balanceError;

      const { data: existingToken, error: tokenFetchError } = await supabase
        .from('user_tokens')
        .select('*')
        .eq('user_id', user.id)
        .eq('property_id', property.id)
        .maybeSingle();

      if (tokenFetchError) throw tokenFetchError;

      if (existingToken) {
        const newTotalTokens = existingToken.tokens_owned + tokenAmount;
        const newAvgPrice =
          (existingToken.average_purchase_price * existingToken.tokens_owned +
            property.price_per_token * tokenAmount) /
          newTotalTokens;

        const { error: updateError } = await supabase
          .from('user_tokens')
          .update({
            tokens_owned: newTotalTokens,
            average_purchase_price: newAvgPrice,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingToken.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('user_tokens')
          .insert({
            user_id: user.id,
            property_id: property.id,
            tokens_owned: tokenAmount,
            average_purchase_price: property.price_per_token,
          });

        if (insertError) throw insertError;
      }

      const { error: transactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          property_id: property.id,
          transaction_type: 'buy',
          tokens: tokenAmount,
          price_per_token: property.price_per_token,
          total_amount: totalCost,
        });

      if (transactionError) throw transactionError;

      const { error: propertyUpdateError } = await supabase
        .from('properties')
        .update({
          available_tokens: property.available_tokens - tokenAmount,
          updated_at: new Date().toISOString(),
        })
        .eq('id', property.id);

      if (propertyUpdateError) throw propertyUpdateError;

      setSuccess(`Successfully purchased ${tokenAmount} tokens!`);
      setTokenAmount(1);
      fetchPropertyDetails();
      fetchUserProfile();

      setTimeout(() => {
        navigate('/portfolio');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'An error occurred during purchase');
    } finally {
      setPurchasing(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600 text-lg">Property not found</p>
      </div>
    );
  }

  const totalCost = tokenAmount * property.price_per_token;
  const canAfford = userProfile ? totalCost <= userProfile.balance : false;
  const hasEnoughTokens = tokenAmount <= property.available_tokens;

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/')}
        className="flex items-center space-x-2 text-slate-600 hover:text-slate-900 transition-colors duration-200"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>Back to Marketplace</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="grid md:grid-cols-2 gap-0">
          <div className="relative h-96 md:h-auto">
            <img
              src={property.image_url}
              alt={property.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-lg text-sm font-medium text-slate-700 capitalize">
              {property.property_type}
            </div>
            <div className="absolute bottom-4 left-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center space-x-2">
              <TrendingUp className="w-5 h-5" />
              <span>{property.annual_yield}% Annual Yield</span>
            </div>
          </div>

          <div className="p-8 space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{property.title}</h1>
              <div className="flex items-center text-slate-600 mt-2">
                <MapPin className="w-5 h-5 mr-2" />
                <span>{property.address}, {property.city}, {property.state}</span>
              </div>
            </div>

            <div className="flex items-center space-x-6 text-slate-600">
              <div className="flex items-center space-x-2">
                <Bed className="w-5 h-5" />
                <span>{property.bedrooms} Beds</span>
              </div>
              <div className="flex items-center space-x-2">
                <Bath className="w-5 h-5" />
                <span>{property.bathrooms} Baths</span>
              </div>
              <div className="flex items-center space-x-2">
                <Maximize className="w-5 h-5" />
                <span>{property.sqft.toLocaleString()} sqft</span>
              </div>
            </div>

            <p className="text-slate-600 leading-relaxed">{property.description}</p>

            <div className="space-y-3 pt-4 border-t border-slate-200">
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Total Property Value</span>
                <span className="text-xl font-bold text-slate-900">{formatCurrency(property.total_value)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Price per Token</span>
                <span className="text-xl font-bold text-blue-600">{formatCurrency(property.price_per_token)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Available Tokens</span>
                <span className="text-lg font-medium text-green-600">
                  {property.available_tokens.toLocaleString()} / {property.total_tokens.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-cyan-600 transition-all duration-300"
                style={{
                  width: `${((property.total_tokens - property.available_tokens) / property.total_tokens) * 100}%`,
                }}
              />
            </div>

            {user && userProfile && (
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Your Balance</span>
                  <span className="text-lg font-semibold text-slate-900">{formatCurrency(userProfile.balance)}</span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Number of Tokens
                  </label>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => setTokenAmount(Math.max(1, tokenAmount - 1))}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors duration-200"
                    >
                      <Minus className="w-5 h-5 text-slate-600" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={property.available_tokens}
                      value={tokenAmount}
                      onChange={(e) => setTokenAmount(Math.max(1, parseInt(e.target.value) || 1))}
                      className="flex-1 text-center px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 font-semibold text-lg"
                    />
                    <button
                      onClick={() => setTokenAmount(Math.min(property.available_tokens, tokenAmount + 1))}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors duration-200"
                    >
                      <Plus className="w-5 h-5 text-slate-600" />
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center text-lg">
                  <span className="font-medium text-slate-700">Total Cost</span>
                  <span className="text-2xl font-bold text-blue-600">{formatCurrency(totalCost)}</span>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                    {success}
                  </div>
                )}

                <button
                  onClick={handlePurchase}
                  disabled={purchasing || !canAfford || !hasEnoughTokens}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-semibold text-lg hover:shadow-lg hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {purchasing ? 'Processing...' : !canAfford ? 'Insufficient Balance' : !hasEnoughTokens ? 'Not Enough Tokens Available' : 'Purchase Tokens'}
                </button>
              </div>
            )}

            {!user && (
              <button
                onClick={() => navigate('/login')}
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-semibold text-lg hover:shadow-lg hover:scale-105 transition-all duration-200"
              >
                Sign In to Purchase
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
