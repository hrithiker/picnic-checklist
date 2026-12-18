
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const categories = [
  'Breakfast',
  'Lunch',
  'Drinks',
  'Essentials',
  'Other',
]

const initialItems = [
  { name: 'Chicken', quantity: '750 g', category: 'Breakfast' },
  { name: 'Paneer for pakora', quantity: '400 g', category: 'Breakfast' },
  { name: 'Besan', quantity: '350 g', category: 'Breakfast' },
  { name: 'Rice flour', quantity: '100 g', category: 'Breakfast' },
  { name: 'Cold drinks', quantity: '3 litres', category: 'Drinks' },
  { name: 'Drinking water', quantity: '10 litres', category: 'Drinks' },
  { name: 'Mutton', quantity: '1.25 kg', category: 'Lunch' },
  { name: 'Rice', quantity: '1 kg', category: 'Lunch' },
  { name: 'Paneer for masala', quantity: '500 g', category: 'Lunch' },
  { name: 'Papad', quantity: '12 pieces', category: 'Lunch' },
  { name: 'Cucumber', quantity: '3 pieces', category: 'Lunch' },
  { name: 'Tomato', quantity: '5 pieces', category: 'Lunch' },
  { name: 'Onion', quantity: '8 pieces', category: 'Lunch' },
  { name: 'Green chilli', quantity: '12 pieces', category: 'Lunch' },
  { name: 'Lemon', quantity: '5 pieces', category: 'Lunch' },
  { name: 'Ginger-garlic paste', quantity: '150 g', category: 'Lunch' },
  { name: 'Cooking oil', quantity: '2 litres', category: 'Essentials' },
  { name: 'Disposable plates', quantity: '10 pieces', category: 'Essentials' },
  { name: 'Disposable glasses', quantity: '12 pieces', category: 'Essentials' },
  { name: 'Tissues and napkins', quantity: '1 pack', category: 'Essentials' },
  { name: 'Garbage bags', quantity: '1 pack', category: 'Essentials' },
  { name: 'Ice box and ice cubes', quantity: 'As required', category: 'Essentials' },
]

function App() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [category, setCategory] = useState('Breakfast')
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState('All')

  const fetchItems = async () => {
    const { data, error } = await supabase
      .from('picnic_items')
      .select('*')
      .eq('list_id', 'picnic-2026')
      .order('created_at', { ascending: true })

    if (error) {
      setError(error.message)
    } else {
      setItems(data || [])
      setError('')
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchItems()

    const channel = supabase
      .channel('picnic-live-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'picnic_items',
          filter: 'list_id=eq.picnic-2026',
        },
        () => {
          fetchItems()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const addItem = async (e) => {
    e.preventDefault()

    if (!name.trim()) return

    setAdding(true)
    setError('')

    const { error } = await supabase
      .from('picnic_items')
      .insert({
        name: name.trim(),
        quantity: quantity.trim(),
        category,
        list_id: 'picnic-2026',
      })

    if (error) {
      setError(error.message)
    } else {
      setName('')
      setQuantity('')
      await fetchItems()
    }

    setAdding(false)
  }

  const toggleItem = async (item) => {
    const { error } = await supabase
      .from('picnic_items')
      .update({ is_done: !item.is_done })
      .eq('id', item.id)

    if (error) setError(error.message)
  }

  const deleteItem = async (id) => {
    const confirmed = window.confirm('Delete this item?')
    if (!confirmed) return

    const { error } = await supabase
      .from('picnic_items')
      .delete()
      .eq('id', id)

    if (error) setError(error.message)
  }

  const completed = items.filter(item => item.is_done).length
  const progress = items.length
    ? Math.round((completed / items.length) * 100)
    : 0

  const filteredItems = filter === 'All'
    ? items
    : filter === 'Completed'
      ? items.filter(item => item.is_done)
      : filter === 'Pending'
        ? items.filter(item => !item.is_done)
        : items.filter(item => item.category === filter)

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">

        {/* Header */}
        <header className="mb-8 text-center">
          <div className="mb-3 text-5xl">🧺</div>
          <h1 className="text-3xl font-bold tracking-tight text-green-800 sm:text-4xl">
            Picnic Planner
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Our picnic • 6 people • Shared shopping list
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-sm font-medium text-green-800">
            <span className="h-2 w-2 rounded-full bg-green-500"></span>
            Live shared checklist
          </div>
        </header>

        {/* Progress */}
        <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">
              Shopping progress
            </h2>
            <span className="text-sm font-bold text-green-700">
              {progress}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-green-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex justify-between text-sm text-gray-500">
            <span>{completed} purchased</span>
            <span>{items.length - completed} remaining</span>
          </div>
        </section>

        {/* Add item */}
        <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">
            + Add shopping item
          </h2>

          <form onSubmit={addItem} className="space-y-3">
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Item name (e.g. Potatoes)"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
              required
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                placeholder="Quantity (e.g. 1 kg)"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-green-600"
              />

              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-green-600"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={adding || !name.trim()}
              className="w-full rounded-xl bg-green-700 py-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {adding ? 'Adding...' : 'Add to checklist'}
            </button>
          </form>
        </section>

        {/* Filters */}
        <section className="mb-5 flex gap-2 overflow-x-auto pb-2">
          {['All', 'Pending', 'Completed', ...categories].map(option => (
            <button
              key={option}
              onClick={() => setFilter(option)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                filter === option
                  ? 'bg-green-700 text-white'
                  : 'bg-white text-gray-600 hover:bg-green-50'
              }`}
            >
              {option}
            </button>
          ))}
        </section>

        {/* Checklist */}
        <section className="space-y-3">
          {loading ? (
            <div className="rounded-2xl bg-white p-10 text-center text-gray-500">
              Loading shopping list...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center text-gray-500">
              No items found.
            </div>
          ) : (
            categories.map(cat => {
              const categoryItems = filteredItems.filter(
                item => item.category === cat
              )

              if (!categoryItems.length) return null

              return (
                <div key={cat} className="overflow-hidden rounded-2xl bg-white shadow-sm">
                  <div className="border-b border-gray-100 px-5 py-4">
                    <h3 className="font-semibold text-gray-800">
                      {cat === 'Breakfast' ? '🍗' :
                       cat === 'Lunch' ? '🍛' :
                       cat === 'Drinks' ? '🥤' :
                       cat === 'Essentials' ? '🧺' : '📦'} {cat}
                      <span className="ml-2 text-sm font-normal text-gray-400">
                        ({categoryItems.length})
                      </span>
                    </h3>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {categoryItems.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 px-5 py-4 transition hover:bg-gray-50"
                      >
                        <input
                          type="checkbox"
                          checked={item.is_done}
                          onChange={() => toggleItem(item)}
                          className="h-5 w-5 shrink-0 cursor-pointer accent-green-700"
                        />

                        <div className="min-w-0 flex-1">
                          <p className={`font-medium ${
                            item.is_done
                              ? 'text-gray-400 line-through'
                              : 'text-gray-800'
                          }`}>
                            {item.name}
                          </p>
                          {item.quantity && (
                            <p className="mt-1 text-xs text-gray-400">
                              {item.quantity}
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => deleteItem(item.id)}
                          title="Delete item"
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          🗑️
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })
          )}
        </section>

        {error && (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <footer className="mt-8 text-center text-xs text-gray-400">
          Made for our picnic ❤️
          <br />
          Everyone can add, remove and update items.
        </footer>

      </div>
    </main>
  )
}

export default App
