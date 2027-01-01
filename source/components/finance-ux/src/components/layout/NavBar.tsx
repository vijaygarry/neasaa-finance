import { useState } from 'react';
import {
  AppBar, Toolbar, Typography, Button, Box, Menu, MenuItem,
  IconButton, Drawer, List, ListItemButton, ListItemText, Collapse, Divider,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { useNavigate, useLocation } from 'react-router-dom';
import { navItems, NavItem } from './navMenuConfig';

export default function NavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [openMenu, setOpenMenu] = useState<{ label: string; anchor: HTMLElement } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  const handleOpen = (label: string, event: React.MouseEvent<HTMLButtonElement>) => {
    setOpenMenu({ label, anchor: event.currentTarget });
  };

  const handleClose = () => setOpenMenu(null);

  const handleSubNav = (path: string) => {
    navigate(path);
    handleClose();
  };

  const isActive = (item: NavItem) => {
    if ('paths' in item) return item.paths.some(p => location.pathname === p.path.split('?')[0]);
    return location.pathname === item.path;
  };

  const toggleDrawer = () => setDrawerOpen(prev => !prev);

  const handleDrawerNav = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
    setExpandedItem(null);
  };

  const toggleExpand = (label: string) => {
    setExpandedItem(prev => (prev === label ? null : label));
  };

  return (
    <AppBar position="static">
      <Toolbar>
        <Box
          component="img"
          src="/logo_icon.jpg"
          alt="Neasaa Finance"
          onClick={() => navigate('/')}
          sx={{ height: 40, width: 40, borderRadius: 1, mr: 1, cursor: 'pointer', bgcolor: 'white', p: '3px' }}
        />
        <Typography
          variant="h6"
          sx={{ mr: 4, cursor: 'pointer', fontWeight: 'bold', flexGrow: { xs: 1, md: 0 } }}
          onClick={() => navigate('/')}
        >
          Neasaa Finance
        </Typography>

        {/* Desktop nav */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 1 }}>
          {navItems.map((item) => {
            const active = isActive(item);
            const buttonSx = {
              fontWeight: active ? 'bold' : 'normal',
              borderBottom: active ? '2px solid white' : '2px solid transparent',
              borderRadius: 0,
            };

            if ('paths' in item) {
              return (
                <span key={item.label}>
                  <Button
                    color="inherit"
                    onClick={(e) => handleOpen(item.label, e)}
                    endIcon={<KeyboardArrowDownIcon />}
                    sx={buttonSx}
                  >
                    {item.label}
                  </Button>
                  <Menu
                    anchorEl={openMenu?.label === item.label ? openMenu.anchor : null}
                    open={openMenu?.label === item.label}
                    onClose={handleClose}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                    slotProps={{
                      paper: {
                        sx: {
                          bgcolor: 'primary.main',
                          color: 'white',
                          mt: 0.5,
                          minWidth: 200,
                        },
                      },
                    }}
                  >
                    {item.paths.map((sub) => (
                      <MenuItem
                        key={sub.path}
                        onClick={() => handleSubNav(sub.path)}
                        sx={{
                          fontSize: '0.875rem',
                          fontWeight: 500,
                          letterSpacing: '0.02857em',
                          fontFamily: 'inherit',
                          textTransform: 'uppercase',
                          '&:hover': { bgcolor: 'primary.dark' },
                        }}
                      >
                        {sub.label}
                      </MenuItem>
                    ))}
                  </Menu>
                </span>
              );
            }

            return (
              <Button
                key={item.path}
                color="inherit"
                onClick={() => navigate(item.path)}
                sx={buttonSx}
              >
                {item.label}
              </Button>
            );
          })}
        </Box>

        {/* Mobile hamburger */}
        <IconButton
          color="inherit"
          edge="end"
          onClick={toggleDrawer}
          sx={{ display: { xs: 'flex', md: 'none' } }}
          aria-label="open navigation menu"
        >
          <MenuIcon />
        </IconButton>
      </Toolbar>

      {/* Mobile drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{ paper: { sx: { width: 260, bgcolor: 'primary.main', color: 'white' } } }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', p: 1 }}>
          <IconButton color="inherit" onClick={() => setDrawerOpen(false)} aria-label="close navigation menu">
            <CloseIcon />
          </IconButton>
        </Box>
        <Divider sx={{ borderColor: 'rgba(255,255,255,0.2)' }} />
        <List disablePadding>
          {navItems.map((item) => {
            if ('paths' in item) {
              const expanded = expandedItem === item.label;
              return (
                <Box key={item.label}>
                  <ListItemButton onClick={() => toggleExpand(item.label)} sx={{ color: 'white' }}>
                    <ListItemText primary={item.label} slotProps={{ primary: { style: { fontWeight: 600 } } }} />
                    {expanded ? <ExpandLess /> : <ExpandMore />}
                  </ListItemButton>
                  <Collapse in={expanded} timeout="auto" unmountOnExit>
                    <List disablePadding>
                      {item.paths.map((sub) => (
                        <ListItemButton
                          key={sub.path}
                          onClick={() => handleDrawerNav(sub.path)}
                          sx={{ pl: 4, color: 'white', '&:hover': { bgcolor: 'primary.dark' } }}
                        >
                          <ListItemText primary={sub.label} slotProps={{ primary: { style: { fontSize: '0.875rem' } } }} />
                        </ListItemButton>
                      ))}
                    </List>
                  </Collapse>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
                </Box>
              );
            }

            return (
              <Box key={item.path}>
                <ListItemButton onClick={() => handleDrawerNav(item.path)} sx={{ color: 'white' }}>
                  <ListItemText primary={item.label} slotProps={{ primary: { style: { fontWeight: 600 } } }} />
                </ListItemButton>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
              </Box>
            );
          })}
        </List>
      </Drawer>
    </AppBar>
  );
}
