package com.fieldflow.backend.auth;

import com.fieldflow.backend.user.Rol;
import java.io.Serial;
import java.io.Serializable;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

@Getter
public class SessionUser implements UserDetails, Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private final UUID sub;
    private final String email;
    private final String nombre;
    private final String telefono;
    private final Rol rol;
    private final String password;

    public SessionUser(UUID sub, String email, String nombre, String telefono, Rol rol, String password) {
        this.sub = sub;
        this.email = email;
        this.nombre = nombre;
        this.telefono = telefono;
        this.rol = rol;
        this.password = password;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + rol.name()));
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}
