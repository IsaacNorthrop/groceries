import { useState } from 'react';
import './App.css';

function App() {
  const [roommates, setRoommates] = useState(['You', 'Roommate 1']);
  const [newRoommateName, setNewRoommateName] = useState('');
  const [items, setItems] = useState([]);
  const [showReport, setShowReport] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Helper to calculate equal split
  const calculateEqualSplit = (participatingList) => {
    return participatingList.length > 0 ? Math.round(100 / participatingList.length) : 0;
  };

  // Initialize splits for all current roommates - all start at 0%
  const getInitialSplits = () => {
    const splits = {};
    roommates.forEach(rm => {
      splits[rm] = 0;
    });
    return splits;
  };

  // Current item state - splits default to 0 for all roommates
  const [currentItem, setCurrentItem] = useState({ 
    price: '', 
    splits: getInitialSplits(), 
    isNonGrocery: false 
  });

  const addRoommate = () => {
    if (newRoommateName.trim() && !roommates.includes(newRoommateName.trim())) {
      const newRoommates = [...roommates, newRoommateName.trim()];
      setRoommates(newRoommates);
      setNewRoommateName('');
      
      // Add new roommate with 0% split
      setCurrentItem(prev => ({ 
        ...prev, 
        splits: { ...prev.splits, [newRoommateName.trim()]: 0 }
      }));
    }
  };

  const removeRoommate = (name) => {
    if (roommates.length > 1) {
      const newRoommates = roommates.filter(r => r !== name);
      setRoommates(newRoommates);
      
      // Remove roommate from splits
      const newSplits = { ...currentItem.splits };
      delete newSplits[name];
      setCurrentItem(prev => ({ ...prev, splits: newSplits }));
    }
  };

  const updateItemSplit = (roommate, percentage) => {
    setCurrentItem(prev => ({
      ...prev,
      splits: { ...prev.splits, [roommate]: percentage }
    }));
  };

  const toggleRoommateParticipation = (roommate, isParticipating) => {
    // Get current participating roommates
    const currentlyParticipating = roommates.filter(rm => (currentItem.splits[rm] || 0) > 0);
    
    let newParticipating;
    if (isParticipating) {
      // Add this roommate to participating list
      newParticipating = [...new Set([...currentlyParticipating, roommate])];
    } else {
      // Remove this roommate from participating list
      newParticipating = currentlyParticipating.filter(rm => rm !== roommate);
    }
    
    // Calculate new equal split
    const equalSplit = calculateEqualSplit(newParticipating);
    
    // Build new splits object
    const newSplits = {};
    roommates.forEach(rm => {
      if (newParticipating.includes(rm)) {
        newSplits[rm] = equalSplit;
      } else {
        newSplits[rm] = 0;
      }
    });
    
    setCurrentItem(prev => ({
      ...prev,
      splits: newSplits
    }));
  };

  const addItem = () => {
    // Clear any previous error
    setErrorMessage('');
    
    if (!currentItem.price) {
      setErrorMessage('Please enter a price');
      return;
    }
    
    // Check if at least one roommate is selected (has percentage > 0)
    const hasSelectedRoommates = Object.values(currentItem.splits).some(split => split > 0);
    if (!hasSelectedRoommates) {
      setErrorMessage('Please select at least one roommate to split this item');
      return;
    }
    
    const basePrice = parseFloat(currentItem.price);
    // Calculate tax: 5% base + 7% additional if non-grocery (12% total)
    const taxRate = currentItem.isNonGrocery ? 0.12 : 0.05;
    const finalPrice = basePrice * (1 + taxRate);
    
    // Use current splits
    const splits = { ...currentItem.splits };
    
    setItems([...items, { 
      id: Date.now(),
      basePrice,
      price: finalPrice,
      taxRate,
      isNonGrocery: currentItem.isNonGrocery,
      splits 
    }]);
    
    // Reset form with fresh zero splits
    const freshSplits = {};
    roommates.forEach(rm => {
      freshSplits[rm] = 0;
    });
    setCurrentItem({ price: '', splits: freshSplits, isNonGrocery: false });
  };

  const removeItem = (id) => {
    setItems(items.filter(item => item.id !== id));
  };

  const calculateTotals = () => {
    // Get all unique roommate names from current roommates and all item splits
    const allRoommates = new Set([
      ...roommates,
      ...items.flatMap(item => Object.keys(item.splits))
    ]);
    
    return Array.from(allRoommates).reduce((totals, roommate) => {
      totals[roommate] = items.reduce((sum, item) => {
        const percentage = item.splits[roommate] || 0;
        return sum + (item.price * percentage / 100);
      }, 0);
      return totals;
    }, {});
  };



  const startNewBill = () => {
    setItems([]);
    setErrorMessage('');
    // Reset with zero splits
    const freshSplits = {};
    roommates.forEach(rm => {
      freshSplits[rm] = 0;
    });
    setCurrentItem({ price: '', splits: freshSplits, isNonGrocery: false });
    setShowReport(false);
  };

  const totals = calculateTotals();
  const grandTotal = items.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="App">
      <header className="App-header">
        <h1>🛒 Grocery Bill Splitter</h1>
        <p>Split grocery bills fairly with your roommates</p>
      </header>
      
      <main className="App-main">
        {!showReport ? (
          <>
            {/* Roommate Management */}
            <div className="card">
              <h2>Manage Roommates</h2>
              <div className="roommate-list">
                {roommates.map((roommate, index) => (
                  <div key={index} className="roommate-item">
                    <span>{roommate}</span>
                    {roommates.length > 1 && (
                      <button 
                        className="remove-btn"
                        onClick={() => removeRoommate(roommate)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="add-roommate">
                <input
                  type="text"
                  placeholder="Add roommate name"
                  value={newRoommateName}
                  onChange={(e) => setNewRoommateName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addRoommate()}
                />
                <button onClick={addRoommate}>Add</button>
              </div>
            </div>

            {/* Add Item */}
            <div className="card">
              <h2>Add Item</h2>
              {errorMessage && (
                <div className="error-message">
                  {errorMessage}
                </div>
              )}
              <div className="item-form">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Price ($)"
                  value={currentItem.price}
                  onChange={(e) => setCurrentItem({ ...currentItem, price: e.target.value })}
                />
                <div className="tax-checkbox">
                  <label>
                    <input
                      type="checkbox"
                      checked={currentItem.isNonGrocery}
                      onChange={(e) => setCurrentItem({ ...currentItem, isNonGrocery: e.target.checked })}
                    />
                    Is this item not groceries?
                  </label>
                  <span className="tax-info">
                    {currentItem.isNonGrocery ? '12% tax' : '5% tax'}
                  </span>
                </div>
              </div>
              
              <div className="splits-section">
                <h3>Split Between:</h3>
                <div className="splits-grid">
                  {roommates.map(roommate => {
                    const splitValue = currentItem.splits[roommate] || 0;
                    const isParticipating = splitValue > 0;
                    return (
                      <div key={roommate} className="split-item">
                        <div className="roommate-checkbox">
                          <input
                            type="checkbox"
                            checked={isParticipating}
                            onChange={(e) => toggleRoommateParticipation(roommate, e.target.checked)}
                          />
                          <label>{roommate}</label>
                        </div>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={splitValue}
                          onChange={(e) => updateItemSplit(roommate, parseInt(e.target.value) || 0)}
                          disabled={!isParticipating}
                        />
                        <span>%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              
              <button className="add-item-btn" onClick={addItem}>
                Add Item
              </button>
            </div>

            {/* Current Bill */}
            {items.length > 0 && (
              <div className="card">
                <h2>Current Bill</h2>
                <div className="items-list">
                  {items.map(item => (
                    <div key={item.id} className="bill-item">
                      <div className="item-info">
                        <span className="item-name">
                          ${item.basePrice.toFixed(2)} + {(item.taxRate * 100).toFixed(0)}% tax
                          {item.isNonGrocery && <span className="non-grocery-tag">Non-Grocery</span>}
                        </span>
                        <span className="item-price">${item.price.toFixed(2)}</span>
                      </div>
                      <div className="item-splits">
                        {Object.entries(item.splits).map(([roommate, percentage]) => (
                          percentage > 0 && (
                            <span key={roommate} className="split-tag">
                              {roommate}: {percentage}%
                            </span>
                          )
                        ))}
                      </div>
                      <button 
                        className="remove-btn"
                        onClick={() => removeItem(item.id)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="bill-total">
                  <strong>Total: ${grandTotal.toFixed(2)}</strong>
                </div>
                <div className="bill-actions">
                  <button className="report-btn" onClick={() => setShowReport(true)}>
                    Generate Report
                  </button>
                  <button className="cancel-btn" onClick={startNewBill}>
                    Start New Bill
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          /* Report View */
          <div className="card report-card">
            <h2>Bill Report</h2>
            <div className="report-summary">
              <div className="total-amount">
                <h3>Total Bill: ${grandTotal.toFixed(2)}</h3>
              </div>
              <div className="individual-amounts">
                {/* Show all roommates who have amounts > 0, plus current roommates */}
                {[...new Set([...roommates, ...Object.keys(totals).filter(name => totals[name] > 0)])].map(roommate => (
                  <div key={roommate} className="roommate-total">
                    <span className="roommate-name">{roommate}</span>
                    <span className="amount">${(totals[roommate] || 0).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="report-details">
              <h3>Item Breakdown</h3>
              {items.map(item => (
                <div key={item.id} className="report-item">
                  <div className="item-header">
                    <span>
                      ${item.basePrice.toFixed(2)} + {(item.taxRate * 100).toFixed(0)}% tax
                      {item.isNonGrocery && <span className="non-grocery-tag">Non-Grocery</span>}
                    </span>
                    <span>${item.price.toFixed(2)}</span>
                  </div>
                  <div className="item-breakdown">
                    {Object.entries(item.splits).length > 0 ? (
                      Object.entries(item.splits).map(([roommate, percentage]) => (
                        <div key={roommate} className="breakdown-line">
                          <span>{roommate}: {percentage}%</span>
                          <span>${(item.price * percentage / 100).toFixed(2)}</span>
                        </div>
                      ))
                    ) : (
                      <div className="breakdown-line">
                        <span>No splits recorded for this item</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="report-actions">
              <button onClick={() => setShowReport(false)}>Back to Bill</button>
              <button className="cancel-btn" onClick={startNewBill}>Start New Bill</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;