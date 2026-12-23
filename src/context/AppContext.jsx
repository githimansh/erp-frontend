import {createContext, useEffect, useState} from "react";
import toast, {Toaster} from "react-hot-toast";

function deadline(token) {
    try {
        const {iat,exp}=JSON.parse(atob(token.split(".")[1].replaceAll("-","+").replaceAll("_","/")));
        return Math.min(exp,iat+21600)*1000 || 0;
    } catch {
        return 0;
    }
}

export const AppContext = createContext(null);

export const AppContextProvider = (props) => {

    const [categories, setCategories] = useState([]);
    const [itemsData, setItemsData] = useState([]);
    const [auth, setAuth] = useState({token: null, role: null});
    const [cartItems, setCartItems] = useState([]);

    const addToCart = (item) => {
        const existingItem = cartItems.find(cartItem => cartItem.name === item.name);
        if (existingItem) {
            setCartItems(cartItems.map(cartItem => cartItem.name === item.name ? {...cartItem, quantity: cartItem.quantity + 1} : cartItem));
        } else {
            setCartItems([...cartItems, {...item, quantity: 1}]);
        }
    }

    const removeFromCart = (itemId) => {
        setCartItems(cartItems.filter(item => item.itemId !== itemId));
    }

    const updateQuantity = (itemId, newQuantity) => {
        setCartItems(cartItems.map(item => item.itemId === itemId ? {...item, quantity: newQuantity} : item));
    }

    useEffect(() => {
        function sync(){
            const token=localStorage.getItem("token");
            if(token && Date.now()>=deadline(token)){
                localStorage.removeItem("token");
                localStorage.removeItem("role");
                toast.error("Your session has expired. Please log in again.",{id:"expiry"});
            }
            const current=localStorage.getItem("token");
            if(!current){
                setCartItems([]);
                setCategories([]);
                setItemsData([]);
                window.history.replaceState(null,"","/login");
            }
            setAuth({token:current,role:localStorage.getItem("role")});
        }
        sync();
        const timer=auth.token ? setTimeout(sync,Math.max(0,deadline(auth.token)-Date.now())) : null;
        window.addEventListener("focus",sync);
        window.addEventListener("storage",sync);
        return ()=>{
            clearTimeout(timer);
            window.removeEventListener("focus",sync);
            window.removeEventListener("storage",sync);
        };
    },[auth.token]);

    useEffect(()=>{
        async function copy(event){
            if(event.target.isContentEditable || event.target.closest("button,input,textarea,select,a,summary,[role=button]"))return;
            const text=window.getSelection()?.toString();
            if(!text?.trim())return;
            try {
                await navigator.clipboard.writeText(text);
                toast.success("Copied: "+text,{id:"clipboard",duration:3000,style:{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}});
            } catch {
                toast.error("Could not copy. Check clipboard permission.",{id:"clipboard"});
            }
        }
        document.addEventListener("dblclick",copy);
        return ()=>document.removeEventListener("dblclick",copy);
    },[]);

    const setAuthData = (token, role) => {
        setAuth({token, role});
    }

    const clearCart = () => {
        setCartItems([]);
    }

    

    const contextValue = {
        categories,
        setCategories,
        auth,
        setAuthData,
        itemsData,
        setItemsData,
        addToCart,
        cartItems,
        removeFromCart,
        updateQuantity,
        clearCart
    }

    return <AppContext.Provider value={contextValue}>
        <Toaster position="top-right" toastOptions={{className:"rf-toast"}}/>{props.children}
    </AppContext.Provider>
}
