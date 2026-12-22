import { Outlet } from 'react-router-dom';
import UserNavbar from '../components/user/UserNavbar.jsx';
import UserFooter from '../components/user/UserFooter.jsx';
import '../styles/user.css';

export default function UserLayout() {
  return <div className="user-app"><UserNavbar /><main className="user-main"><Outlet /></main><UserFooter /></div>;
}
