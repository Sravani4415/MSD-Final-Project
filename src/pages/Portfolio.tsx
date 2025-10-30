import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, UserProfile } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { TrendingUp, Wallet, PieChart, Activity, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface PortfolioItem {
  id: string;
  property: {
    id: string;
    title: string;
    city: string;
    state: string;
    image_url: string;
    price_per_token: number;
    annual_yield: number;
    property_type: string;
  };
  tokens_owned: number;
  average_purchase_price: number;
}

interface TransactionItem {
  id: string;
  property: {
    title: string;
  };
  transaction_type: string;
  tokens: number;
  price_per_token: number;
  total_amount: number;
  created_at: string;
}

export function Portfolio() {
  const { user } = useAuth();
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchPortfolio();
      fetchTransactions();
      fetchUserProfile();
    }
  }, [user]);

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

  const fetchPortfolio = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_tokens')
        .select(`
          id,
          tokens_owned,
          average_purchase_price,
          property:properties (
            id,
            title,
            city,
            state,
            image_url,
            price_per_token,
            annual_yield,
            property_type
          )
        `)
        .eq('user_id', user.id)
        .gt('tokens_owned', 0);

      if (error) throw error;
      setPortfolio(data as any || []);
    } catch (error) {
      console.error('Error fetching portfolio:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('transactions')
        .select(`
          id,
          transaction_type,
          tokens,
          price_per_token,
          total_amount,
          created_at,
          property:properties (
            title
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setTransactions(data as any || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateTotalInvested = () => {
    return portfolio.reduce((sum, item) => {
      return sum + item.tokens_owned * item.average_purchase_price;
    }, 0);
  };

  const calculateCurrentValue = () => {
    return portfolio.reduce((sum, item) => {
      return sum + item.tokens_owned * item.property.price_per_token;
    }, 0);
  };

  const calculateTotalGainLoss = () => {
    const invested = calculateTotalInvested();
    const current = calculateCurrentValue();
    return current - invested;
  };

  const calculateGainLossPercentage = () => {
    const invested = calculateTotalInvested();
    if (invested === 0) return 0;
    return ((calculateTotalGainLoss() / invested) * 100);
  };

  const totalInvested = calculateTotalInvested();
  const currentValue = calculateCurrentValue();
  const totalGainLoss = calculateTotalGainLoss();
  const gainLossPercentage = calculateGainLossPercentage();
  const isPositive = totalGainLoss >= 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
          My Portfolio
        </h1>
        <p className="text-slate-600 mt-2">Track your real estate investments and performance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 text-sm">Available Balance</span>
            <Wallet className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatCurrency(userProfile?.balance || 0)}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 text-sm">Total Invested</span>
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatCurrency(totalInvested)}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 text-sm">Current Value</span>
            <PieChart className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatCurrency(currentValue)}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 text-sm">Total Gain/Loss</span>
            <Activity className="w-5 h-5 text-blue-600" />
          </div>
          <div className={`text-2xl font-bold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {formatCurrency(Math.abs(totalGainLoss))}
          </div>
          <div className={`flex items-center space-x-1 text-sm font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
            <span>{Math.abs(gainLossPercentage).toFixed(2)}%</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-2xl font-bold text-slate-900">My Properties</h2>

          {portfolio.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <PieChart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">No properties yet</h3>
              <p className="text-slate-600 mb-6">Start building your real estate portfolio today</p>
              <Link
                to="/"
                className="inline-block px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-medium hover:shadow-lg hover:scale-105 transition-all duration-200"
              >
                Browse Properties
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {portfolio.map((item) => {
                const invested = item.tokens_owned * item.average_purchase_price;
                const currentVal = item.tokens_owned * item.property.price_per_token;
                const gainLoss = currentVal - invested;
                const gainLossPercent = (gainLoss / invested) * 100;
                const isItemPositive = gainLoss >= 0;

                return (
                  <Link
                    key={item.id}
                    to={`/property/${item.property.id}`}
                    className="block bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
                  >
                    <div className="flex flex-col sm:flex-row">
                      <div className="sm:w-48 h-48 sm:h-auto">
                        <img
                          src={item.property.image_url}
                          alt={item.property.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 p-6 space-y-4">
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">{item.property.title}</h3>
                          <p className="text-slate-600 text-sm">{item.property.city}, {item.property.state}</p>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <p className="text-xs text-slate-600">Tokens Owned</p>
                            <p className="text-lg font-semibold text-slate-900">{item.tokens_owned.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Avg. Price</p>
                            <p className="text-lg font-semibold text-slate-900">{formatCurrency(item.average_purchase_price)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Current Value</p>
                            <p className="text-lg font-semibold text-blue-600">{formatCurrency(currentVal)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Gain/Loss</p>
                            <div className={`text-lg font-semibold ${isItemPositive ? 'text-green-600' : 'text-red-600'}`}>
                              {formatCurrency(Math.abs(gainLoss))}
                              <span className="text-xs ml-1">({gainLossPercent.toFixed(1)}%)</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 text-sm">
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-medium capitalize">
                            {item.property.property_type}
                          </span>
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                            {item.property.annual_yield}% APY
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-slate-900">Recent Transactions</h2>

          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            {transactions.length === 0 ? (
              <div className="p-8 text-center">
                <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600">No transactions yet</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="p-4 hover:bg-slate-50 transition-colors duration-200">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-semibold text-slate-900 text-sm">{transaction.property.title}</p>
                        <p className="text-xs text-slate-600 mt-1">{formatDate(transaction.created_at)}</p>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        transaction.transaction_type === 'buy'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {transaction.transaction_type.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">{transaction.tokens} tokens</span>
                      <span className="font-semibold text-slate-900">{formatCurrency(transaction.total_amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
